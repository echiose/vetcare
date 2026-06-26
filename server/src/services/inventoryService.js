const prisma = require("../config/prisma");
const notificationService = require("./notificationService");

const productInclude = {
  category: true,
};

const orderInclude = {
  owner: {
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
        },
      },
    },
  },
  items: {
    include: {
      product: {
        include: {
          category: true,
        },
      },
    },
  },
};

const requireAdmin = (user) => {
  if (user.role !== "ADMIN") {
    throw new Error("Only admin can perform this action");
  }
};

const requireClient = (user) => {
  if (user.role !== "CLIENT" || !user.ownerProfile?.id) {
    throw new Error("Only clients can perform this action");
  }
};

const toMoney = (value) => {
  return Number(value || 0);
};

const hasActivePrescription = async (ownerId, productId) => {
  const prescription = await prisma.prescription.findFirst({
    where: {
      ownerId,
      productId,
      isActive: true,
      OR: [{ validUntil: null }, { validUntil: { gte: new Date() } }],
    },
  });

  return Boolean(prescription);
};

const enrichProductsForClient = async (products, user) => {
  if (user.role !== "CLIENT" || !user.ownerProfile?.id) {
    return products.map((product) => ({
      ...product,
      canBuy: !product.requiresPrescription,
      prescriptionAvailable: false,
    }));
  }

  const ownerId = user.ownerProfile.id;

  return Promise.all(
    products.map(async (product) => {
      const prescriptionAvailable = product.requiresPrescription
        ? await hasActivePrescription(ownerId, product.id)
        : true;

      return {
        ...product,
        canBuy: product.isActive && product.stock > 0 && prescriptionAvailable,
        prescriptionAvailable,
      };
    })
  );
};

const getCategories = async () => {
  return prisma.productCategory.findMany({
    orderBy: {
      name: "asc",
    },
    include: {
      _count: {
        select: {
          products: true,
        },
      },
    },
  });
};

const createCategory = async (user, data) => {
  requireAdmin(user);

  if (!data.name?.trim()) {
    throw new Error("Category name is required");
  }

  return prisma.productCategory.create({
    data: {
      name: data.name.trim(),
      description: data.description?.trim() || null,
    },
  });
};

const updateCategory = async (user, id, data) => {
  requireAdmin(user);

  if (!data.name?.trim()) {
    throw new Error("Category name is required");
  }

  return prisma.productCategory.update({
    where: { id },
    data: {
      name: data.name.trim(),
      description: data.description?.trim() || null,
    },
  });
};

const getProducts = async (user, filters = {}) => {
  const where = {};

  if (user.role !== "ADMIN") {
    where.isActive = true;
  } else if (filters.status === "ACTIVE") {
    where.isActive = true;
  } else if (filters.status === "INACTIVE") {
    where.isActive = false;
  }

  if (filters.categoryId) {
    where.categoryId = filters.categoryId;
  }

  if (filters.prescription === "required") {
    where.requiresPrescription = true;
  } else if (filters.prescription === "regular") {
    where.requiresPrescription = false;
  }

  if (filters.search) {
    where.OR = [
      { name: { contains: filters.search, mode: "insensitive" } },
      { description: { contains: filters.search, mode: "insensitive" } },
    ];
  }

  const products = await prisma.product.findMany({
    where,
    include: productInclude,
    orderBy: {
      name: "asc",
    },
  });

  return enrichProductsForClient(products, user);
};

const createProduct = async (user, data) => {
  requireAdmin(user);

  const price = Number(data.price);
  const stock = Number(data.stock || 0);

  if (!data.categoryId || !data.name?.trim()) {
    throw new Error("Category and product name are required");
  }

  if (Number.isNaN(price) || price < 0) {
    throw new Error("Price cannot be negative");
  }

  if (!Number.isInteger(stock) || stock < 0) {
    throw new Error("Stock must be a positive integer");
  }

  const product = await prisma.product.create({
    data: {
      categoryId: data.categoryId,
      name: data.name.trim(),
      description: data.description?.trim() || null,
      price,
      stock,
      isActive: data.isActive !== undefined ? Boolean(data.isActive) : true,
      requiresPrescription: Boolean(data.requiresPrescription),
    },
    include: productInclude,
  });

  if (stock > 0) {
    await prisma.stockMovement.create({
      data: {
        productId: product.id,
        type: "IN",
        quantity: stock,
        reason: "Initial stock",
      },
    });
  }

  return product;
};

const updateProduct = async (user, id, data) => {
  requireAdmin(user);

  const price = Number(data.price);

  if (!data.categoryId || !data.name?.trim()) {
    throw new Error("Category and product name are required");
  }

  if (Number.isNaN(price) || price < 0) {
    throw new Error("Price cannot be negative");
  }

  return prisma.product.update({
    where: { id },
    data: {
      categoryId: data.categoryId,
      name: data.name.trim(),
      description: data.description?.trim() || null,
      price,
      isActive: Boolean(data.isActive),
      requiresPrescription: Boolean(data.requiresPrescription),
    },
    include: productInclude,
  });
};

const toggleProductStatus = async (user, id) => {
  requireAdmin(user);

  const product = await prisma.product.findUnique({
    where: { id },
  });

  if (!product) {
    throw new Error("Product not found");
  }

  return prisma.product.update({
    where: { id },
    data: {
      isActive: !product.isActive,
    },
    include: productInclude,
  });
};

const adjustStock = async (user, id, data) => {
  requireAdmin(user);

  const product = await prisma.product.findUnique({
    where: { id },
  });

  if (!product) {
    throw new Error("Product not found");
  }

  const quantity = Number(data.quantity);
  const type = data.type || "IN";

  if (!["IN", "OUT", "ADJUSTMENT"].includes(type)) {
    throw new Error("Invalid stock movement type");
  }

  if (!Number.isInteger(quantity) || quantity < 0) {
    throw new Error("Quantity must be a positive integer");
  }

  let nextStock = product.stock;
  let movementQuantity = quantity;

  if (type === "IN") {
    nextStock += quantity;
  } else if (type === "OUT") {
    nextStock -= quantity;
    movementQuantity = -quantity;
  } else {
    nextStock = quantity;
    movementQuantity = quantity - product.stock;
  }

  if (nextStock < 0) {
    throw new Error("Stock cannot be negative");
  }

  return prisma.$transaction(async (tx) => {
    const updatedProduct = await tx.product.update({
      where: { id },
      data: {
        stock: nextStock,
      },
      include: productInclude,
    });

    await tx.stockMovement.create({
      data: {
        productId: id,
        type,
        quantity: movementQuantity,
        reason: data.reason?.trim() || null,
      },
    });

    return updatedProduct;
  });
};

const getStockMovements = async (user, productId) => {
  requireAdmin(user);

  return prisma.stockMovement.findMany({
    where: productId ? { productId } : undefined,
    include: {
      product: {
        include: {
          category: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
    take: 100,
  });
};

const getOrCreateCart = async (ownerId) => {
  const existingCart = await prisma.cart.findUnique({
    where: { ownerId },
  });

  if (existingCart) {
    return existingCart;
  }

  return prisma.cart.create({
    data: {
      ownerId,
    },
  });
};

const getCart = async (user) => {
  requireClient(user);

  const cart = await getOrCreateCart(user.ownerProfile.id);

  return prisma.cart.findUnique({
    where: { id: cart.id },
    include: {
      items: {
        include: {
          product: {
            include: {
              category: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      },
    },
  });
};

const validateProductForClient = async (ownerId, productId, quantity) => {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    include: productInclude,
  });

  if (!product || !product.isActive) {
    throw new Error("Product is not available");
  }

  if (product.stock < quantity) {
    throw new Error("Not enough stock");
  }

  if (product.requiresPrescription) {
    const prescriptionAvailable = await hasActivePrescription(ownerId, productId);

    if (!prescriptionAvailable) {
      throw new Error("This product requires an active prescription");
    }
  }

  return product;
};

const addCartItem = async (user, data) => {
  requireClient(user);

  const quantity = Number(data.quantity || 1);

  if (!data.productId || !Number.isInteger(quantity) || quantity <= 0) {
    throw new Error("Product and valid quantity are required");
  }

  const ownerId = user.ownerProfile.id;
  await validateProductForClient(ownerId, data.productId, quantity);

  const cart = await getOrCreateCart(ownerId);
  const existingItem = await prisma.cartItem.findUnique({
    where: {
      cartId_productId: {
        cartId: cart.id,
        productId: data.productId,
      },
    },
  });

  if (existingItem) {
    const nextQuantity = existingItem.quantity + quantity;
    await validateProductForClient(ownerId, data.productId, nextQuantity);

    return prisma.cartItem.update({
      where: { id: existingItem.id },
      data: {
        quantity: nextQuantity,
      },
      include: {
        product: {
          include: {
            category: true,
          },
        },
      },
    });
  }

  return prisma.cartItem.create({
    data: {
      cartId: cart.id,
      productId: data.productId,
      quantity,
    },
    include: {
      product: {
        include: {
          category: true,
        },
      },
    },
  });
};

const updateCartItem = async (user, itemId, data) => {
  requireClient(user);

  const quantity = Number(data.quantity);

  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new Error("Valid quantity is required");
  }

  const cart = await getOrCreateCart(user.ownerProfile.id);
  const item = await prisma.cartItem.findFirst({
    where: {
      id: itemId,
      cartId: cart.id,
    },
  });

  if (!item) {
    throw new Error("Cart item not found");
  }

  await validateProductForClient(user.ownerProfile.id, item.productId, quantity);

  return prisma.cartItem.update({
    where: { id: itemId },
    data: {
      quantity,
    },
    include: {
      product: {
        include: {
          category: true,
        },
      },
    },
  });
};

const removeCartItem = async (user, itemId) => {
  requireClient(user);

  const cart = await getOrCreateCart(user.ownerProfile.id);
  const item = await prisma.cartItem.findFirst({
    where: {
      id: itemId,
      cartId: cart.id,
    },
  });

  if (!item) {
    throw new Error("Cart item not found");
  }

  return prisma.cartItem.delete({
    where: { id: itemId },
  });
};

const createOrderFromCart = async (user) => {
  requireClient(user);

  const ownerId = user.ownerProfile.id;
  const cart = await getCart(user);

  if (!cart.items.length) {
    throw new Error("Cart is empty");
  }

  for (const item of cart.items) {
    await validateProductForClient(ownerId, item.productId, item.quantity);
  }

  return prisma.$transaction(async (tx) => {
    const freshItems = await tx.cartItem.findMany({
      where: {
        cartId: cart.id,
      },
      include: {
        product: true,
      },
    });

    const totalPrice = freshItems.reduce((sum, item) => {
      return sum + toMoney(item.product.price) * item.quantity;
    }, 0);

    const order = await tx.order.create({
      data: {
        ownerId,
        totalPrice,
        items: {
          create: freshItems.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            price: item.product.price,
          })),
        },
      },
      include: orderInclude,
    });

    for (const item of freshItems) {
      await tx.product.update({
        where: { id: item.productId },
        data: {
          stock: {
            decrement: item.quantity,
          },
        },
      });

      await tx.stockMovement.create({
        data: {
          productId: item.productId,
          type: "ORDER_CREATED",
          quantity: -item.quantity,
          reason: `Order ${order.id}`,
        },
      });
    }

    await tx.cartItem.deleteMany({
      where: {
        cartId: cart.id,
      },
    });

    return order;
  });
};

const createOrderByAdmin = async (user, data) => {
  requireAdmin(user);

  const { ownerId, items = [] } = data;

  if (!ownerId) {
    throw new Error("Client is required");
  }

  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("At least one product is required");
  }

  const owner = await prisma.ownerProfile.findUnique({
    where: { id: ownerId },
  });

  if (!owner) {
    throw new Error("Client not found");
  }

  const itemMap = new Map();

  items.forEach((item) => {
    const quantity = Number(item.quantity);

    if (!item.productId || !Number.isInteger(quantity) || quantity <= 0) {
      throw new Error("Each order item must have product and valid quantity");
    }

    itemMap.set(item.productId, (itemMap.get(item.productId) || 0) + quantity);
  });

  const normalizedItems = Array.from(itemMap.entries()).map(
    ([productId, quantity]) => ({
      productId,
      quantity,
    })
  );

  for (const item of normalizedItems) {
    await validateProductForClient(ownerId, item.productId, item.quantity);
  }

  return prisma.$transaction(async (tx) => {
    const products = await tx.product.findMany({
      where: {
        id: {
          in: normalizedItems.map((item) => item.productId),
        },
      },
    });

    const productMap = new Map(products.map((product) => [product.id, product]));
    const totalPrice = normalizedItems.reduce((sum, item) => {
      const product = productMap.get(item.productId);
      return sum + toMoney(product.price) * item.quantity;
    }, 0);

    const order = await tx.order.create({
      data: {
        ownerId,
        totalPrice,
        items: {
          create: normalizedItems.map((item) => {
            const product = productMap.get(item.productId);

            return {
              productId: item.productId,
              quantity: item.quantity,
              price: product.price,
            };
          }),
        },
      },
      include: orderInclude,
    });

    for (const item of normalizedItems) {
      await tx.product.update({
        where: { id: item.productId },
        data: {
          stock: {
            decrement: item.quantity,
          },
        },
      });

      await tx.stockMovement.create({
        data: {
          productId: item.productId,
          type: "ORDER_CREATED",
          quantity: -item.quantity,
          reason: `Admin order ${order.id}`,
        },
      });
    }

    return order;
  });
};

const getOrders = async (user) => {
  const where =
    user.role === "CLIENT" ? { ownerId: user.ownerProfile?.id } : undefined;

  if (user.role !== "ADMIN" && user.role !== "CLIENT") {
    throw new Error("Forbidden");
  }

  return prisma.order.findMany({
    where,
    include: orderInclude,
    orderBy: {
      createdAt: "desc",
    },
  });
};

const notifyOrderStatus = async (order) => {
  const recipientEmail = order.owner.user.email;

  return notificationService.createAndSendNotification({
    ownerId: order.ownerId,
    type: "ORDER_STATUS",
    recipientEmail,
    subject: "VetCare order status update",
    body: `
Hello ${order.owner.user.name},

Your order status has been updated.

Order: ${order.id}
Status: ${order.status}
Total: ${Number(order.totalPrice).toFixed(2)}

Thank you,
VetCare
`,
  });
};

const updateOrderStatus = async (user, id, status) => {
  requireAdmin(user);

  if (!["NEW", "PROCESSING", "HANDED", "DELIVERED", "CANCELLED"].includes(status)) {
    throw new Error("Invalid order status");
  }

  const existingOrder = await prisma.order.findUnique({
    where: { id },
    include: {
      items: true,
    },
  });

  if (!existingOrder) {
    throw new Error("Order not found");
  }

  const order = await prisma.$transaction(async (tx) => {
    if (status === "CANCELLED" && existingOrder.status !== "CANCELLED") {
      for (const item of existingOrder.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stock: {
              increment: item.quantity,
            },
          },
        });

        await tx.stockMovement.create({
          data: {
            productId: item.productId,
            type: "ORDER_CANCELLED",
            quantity: item.quantity,
            reason: `Order ${existingOrder.id} cancelled`,
          },
        });
      }
    }

    return tx.order.update({
      where: { id },
      data: {
        status,
      },
      include: orderInclude,
    });
  });

  await notifyOrderStatus(order);

  return order;
};

module.exports = {
  getCategories,
  createCategory,
  updateCategory,
  getProducts,
  createProduct,
  updateProduct,
  toggleProductStatus,
  adjustStock,
  getStockMovements,
  getCart,
  addCartItem,
  updateCartItem,
  removeCartItem,
  createOrderFromCart,
  createOrderByAdmin,
  getOrders,
  updateOrderStatus,
};
