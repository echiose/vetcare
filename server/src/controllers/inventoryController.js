const inventoryService = require("../services/inventoryService");

const handleError = (res, error, status = 400) => {
  return res.status(status).json({
    message: error.message,
  });
};

const getCategories = async (req, res) => {
  try {
    const categories = await inventoryService.getCategories(req.user);
    return res.status(200).json({ data: categories });
  } catch (error) {
    return handleError(res, error);
  }
};

const createCategory = async (req, res) => {
  try {
    const category = await inventoryService.createCategory(req.user, req.body);
    return res.status(201).json({ data: category });
  } catch (error) {
    return handleError(res, error);
  }
};

const updateCategory = async (req, res) => {
  try {
    const category = await inventoryService.updateCategory(
      req.user,
      req.params.id,
      req.body
    );
    return res.status(200).json({ data: category });
  } catch (error) {
    return handleError(res, error);
  }
};

const getProducts = async (req, res) => {
  try {
    const products = await inventoryService.getProducts(req.user, req.query);
    return res.status(200).json({ data: products });
  } catch (error) {
    return handleError(res, error);
  }
};

const createProduct = async (req, res) => {
  try {
    const product = await inventoryService.createProduct(req.user, req.body);
    return res.status(201).json({ data: product });
  } catch (error) {
    return handleError(res, error);
  }
};

const updateProduct = async (req, res) => {
  try {
    const product = await inventoryService.updateProduct(
      req.user,
      req.params.id,
      req.body
    );
    return res.status(200).json({ data: product });
  } catch (error) {
    return handleError(res, error);
  }
};

const toggleProductStatus = async (req, res) => {
  try {
    const product = await inventoryService.toggleProductStatus(
      req.user,
      req.params.id
    );
    return res.status(200).json({ data: product });
  } catch (error) {
    return handleError(res, error);
  }
};

const adjustStock = async (req, res) => {
  try {
    const product = await inventoryService.adjustStock(
      req.user,
      req.params.id,
      req.body
    );
    return res.status(200).json({ data: product });
  } catch (error) {
    return handleError(res, error);
  }
};

const getStockMovements = async (req, res) => {
  try {
    const movements = await inventoryService.getStockMovements(
      req.user,
      req.query.productId
    );
    return res.status(200).json({ data: movements });
  } catch (error) {
    return handleError(res, error);
  }
};

const getCart = async (req, res) => {
  try {
    const cart = await inventoryService.getCart(req.user);
    return res.status(200).json({ data: cart });
  } catch (error) {
    return handleError(res, error);
  }
};

const addCartItem = async (req, res) => {
  try {
    const item = await inventoryService.addCartItem(req.user, req.body);
    return res.status(201).json({ data: item });
  } catch (error) {
    return handleError(res, error);
  }
};

const updateCartItem = async (req, res) => {
  try {
    const item = await inventoryService.updateCartItem(
      req.user,
      req.params.id,
      req.body
    );
    return res.status(200).json({ data: item });
  } catch (error) {
    return handleError(res, error);
  }
};

const removeCartItem = async (req, res) => {
  try {
    await inventoryService.removeCartItem(req.user, req.params.id);
    return res.status(200).json({ message: "Cart item removed" });
  } catch (error) {
    return handleError(res, error);
  }
};

const createOrderFromCart = async (req, res) => {
  try {
    const order = await inventoryService.createOrderFromCart(req.user);
    return res.status(201).json({ data: order });
  } catch (error) {
    return handleError(res, error);
  }
};

const createOrderByAdmin = async (req, res) => {
  try {
    const order = await inventoryService.createOrderByAdmin(req.user, req.body);
    return res.status(201).json({ data: order });
  } catch (error) {
    return handleError(res, error);
  }
};

const getOrders = async (req, res) => {
  try {
    const orders = await inventoryService.getOrders(req.user);
    return res.status(200).json({ data: orders });
  } catch (error) {
    return handleError(res, error);
  }
};

const updateOrderStatus = async (req, res) => {
  try {
    const order = await inventoryService.updateOrderStatus(
      req.user,
      req.params.id,
      req.body.status
    );
    return res.status(200).json({ data: order });
  } catch (error) {
    return handleError(res, error);
  }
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
