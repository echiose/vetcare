const express = require("express");
const inventoryController = require("../controllers/inventoryController");
const { protect } = require("../middlewares/authMiddleware");

const router = express.Router();

router.use(protect);

router.get("/categories", inventoryController.getCategories);
router.post("/categories", inventoryController.createCategory);
router.put("/categories/:id", inventoryController.updateCategory);

router.get("/products", inventoryController.getProducts);
router.post("/products", inventoryController.createProduct);
router.put("/products/:id", inventoryController.updateProduct);
router.patch("/products/:id/status", inventoryController.toggleProductStatus);
router.post("/products/:id/stock", inventoryController.adjustStock);

router.get("/stock-movements", inventoryController.getStockMovements);

router.get("/cart", inventoryController.getCart);
router.post("/cart/items", inventoryController.addCartItem);
router.patch("/cart/items/:id", inventoryController.updateCartItem);
router.delete("/cart/items/:id", inventoryController.removeCartItem);

router.get("/orders", inventoryController.getOrders);
router.post("/orders", inventoryController.createOrderByAdmin);
router.post("/orders/from-cart", inventoryController.createOrderFromCart);
router.patch("/orders/:id/status", inventoryController.updateOrderStatus);

module.exports = router;
