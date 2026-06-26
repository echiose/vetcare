import { useEffect, useState } from "react";
import api from "../api/axios";
import "./AdminInventoryPage.css";

const emptyProductForm = {
  categoryId: "",
  name: "",
  description: "",
  price: "",
  stock: 0,
  isActive: true,
  requiresPrescription: false,
};

const emptyCategoryForm = {
  name: "",
  description: "",
};

const AdminInventoryPage = () => {
  const [activeTab, setActiveTab] = useState("products");
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [movements, setMovements] = useState([]);

  const [productForm, setProductForm] = useState(emptyProductForm);
  const [categoryForm, setCategoryForm] = useState(emptyCategoryForm);
  const [editingProduct, setEditingProduct] = useState(null);
  const [editingCategory, setEditingCategory] = useState(null);
  const [showProductModal, setShowProductModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showStockModal, setShowStockModal] = useState(false);
  const [selectedStockProduct, setSelectedStockProduct] = useState(null);
  const [selectedProductDetails, setSelectedProductDetails] = useState(null);
  const [stockForm, setStockForm] = useState({
    type: "IN",
    quantity: "",
    reason: "",
  });
  const [categorySearch, setCategorySearch] = useState("");
  const [movementSearch, setMovementSearch] = useState("");
  const [filters, setFilters] = useState({
    search: "",
    categoryId: "",
    status: "ALL",
    prescription: "all",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const formatDateTime = (value) => {
    if (!value) return "-";

    return new Date(value).toLocaleString("bg-BG", {
      timeZone: "Europe/Sofia",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams();
      if (filters.search) params.set("search", filters.search);
      if (filters.categoryId) params.set("categoryId", filters.categoryId);
      if (filters.status !== "ALL") params.set("status", filters.status);
      if (filters.prescription !== "all") {
        params.set("prescription", filters.prescription);
      }

      const [categoriesRes, productsRes, movementsRes] =
        await Promise.all([
          api.get("/inventory/categories"),
          api.get(`/inventory/products?${params.toString()}`),
          api.get("/inventory/stock-movements"),
        ]);

      setCategories(categoriesRes.data.data || []);
      setProducts(productsRes.data.data || []);
      setMovements(movementsRes.data.data || []);
    } catch (error) {
      setError(error.response?.data?.message || "Failed to load inventory");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [filters.status, filters.categoryId, filters.prescription]);

  const handleProductChange = (event) => {
    const { name, value, type, checked } = event.target;
    setProductForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleCategoryChange = (event) => {
    const { name, value } = event.target;
    setCategoryForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const resetProductForm = () => {
    setEditingProduct(null);
    setProductForm(emptyProductForm);
  };

  const openCreateProduct = () => {
    setEditingProduct(null);
    setProductForm(emptyProductForm);
    setError("");
    setSuccessMessage("");
    setShowProductModal(true);
  };

  const openEditProduct = (product) => {
    setEditingProduct(product);
    setProductForm({
      categoryId: product.categoryId,
      name: product.name || "",
      description: product.description || "",
      price: product.price || "",
      stock: product.stock || 0,
      isActive: product.isActive,
      requiresPrescription: product.requiresPrescription,
    });
    setError("");
    setSuccessMessage("");
    setShowProductModal(true);
  };

  const closeProductModal = () => {
    setShowProductModal(false);
    resetProductForm();
  };

  const handleSaveProduct = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccessMessage("");

      const payload = {
        ...productForm,
        price: Number(productForm.price),
        stock: Number(productForm.stock || 0),
      };

      if (editingProduct) {
        await api.put(`/inventory/products/${editingProduct.id}`, payload);
        setSuccessMessage("Product updated successfully");
      } else {
        await api.post("/inventory/products", payload);
        setSuccessMessage("Product created successfully");
      }

      closeProductModal();
      await fetchData();
    } catch (error) {
      setError(error.response?.data?.message || "Failed to save product");
    } finally {
      setSaving(false);
    }
  };

  const openEditCategory = (category) => {
    setEditingCategory(category);
    setCategoryForm({
      name: category.name || "",
      description: category.description || "",
    });
    setError("");
    setSuccessMessage("");
    setShowCategoryModal(true);
  };

  const resetCategoryForm = () => {
    setEditingCategory(null);
    setCategoryForm(emptyCategoryForm);
  };

  const openCreateCategory = () => {
    setEditingCategory(null);
    setCategoryForm(emptyCategoryForm);
    setError("");
    setSuccessMessage("");
    setShowCategoryModal(true);
  };

  const handleSaveCategory = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccessMessage("");

      if (editingCategory) {
        await api.put(`/inventory/categories/${editingCategory.id}`, categoryForm);
        setSuccessMessage("Category updated successfully");
      } else {
        await api.post("/inventory/categories", categoryForm);
        setSuccessMessage("Category created successfully");
      }

      closeCategoryModal();
      await fetchData();
    } catch (error) {
      setError(error.response?.data?.message || "Failed to save category");
    } finally {
      setSaving(false);
    }
  };

  const closeCategoryModal = () => {
    setShowCategoryModal(false);
    resetCategoryForm();
  };

  const handleToggleProduct = async (product) => {
    try {
      setError("");
      setSuccessMessage("");
      await api.patch(`/inventory/products/${product.id}/status`);
      setSuccessMessage(product.isActive ? "Product deactivated" : "Product activated");
      await fetchData();
    } catch (error) {
      setError(error.response?.data?.message || "Failed to update product");
    }
  };

  const openStockModal = (product) => {
    setSelectedStockProduct(product);
    setStockForm({
      type: "IN",
      quantity: "",
      reason: "",
    });
    setError("");
    setSuccessMessage("");
    setShowStockModal(true);
  };

  const closeStockModal = () => {
    setShowStockModal(false);
    setSelectedStockProduct(null);
    setStockForm({
      type: "IN",
      quantity: "",
      reason: "",
    });
  };

  const handleStockFormChange = (event) => {
    const { name, value } = event.target;
    setStockForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleAdjustStock = async (event) => {
    event.preventDefault();

    if (!selectedStockProduct) return;

    try {
      setError("");
      setSuccessMessage("");
      await api.post(`/inventory/products/${selectedStockProduct.id}/stock`, {
        type: stockForm.type || "IN",
        quantity: Number(stockForm.quantity),
        reason: stockForm.reason,
      });
      setSuccessMessage("Stock updated successfully");
      closeStockModal();
      await fetchData();
    } catch (error) {
      setError(error.response?.data?.message || "Failed to update stock");
    }
  };

  const applySearch = () => fetchData();

  const totalStock = products.reduce((sum, product) => sum + product.stock, 0);
  const lowStockCount = products.filter((product) => product.stock <= 5).length;
  const categorySearchValue = categorySearch.trim().toLowerCase();
  const filteredCategories = categories.filter((category) => {
    if (!categorySearchValue) return true;

    const searchable = [category.name, category.description]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return searchable.includes(categorySearchValue);
  });
  const movementSearchValue = movementSearch.trim().toLowerCase();
  const filteredMovements = movements.filter((movement) => {
    if (!movementSearchValue) return true;

    const searchable = [
      movement.product?.name,
      movement.product?.category?.name,
      movement.type,
      movement.reason,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return searchable.includes(movementSearchValue);
  });

  if (loading) {
    return (
      <div className="inventory-page">
        <div className="page-card">
          <h1>Inventory</h1>
          <p>Loading products and stock...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="inventory-page">
      <div className="page-card inventory-hero">
        <div>
          <h1>Inventory / Products</h1>
          <p>Manage clinic products, stock, categories and prescription rules.</p>
        </div>
        <button type="button" onClick={fetchData}>Refresh</button>
      </div>

      {error && <p className="alert alert-error">{error}</p>}
      {successMessage && <p className="alert alert-success">{successMessage}</p>}

      <div className="inventory-stats">
        <div><span>Products</span><strong>{products.length}</strong></div>
        <div><span>Total Stock</span><strong>{totalStock}</strong></div>
        <div><span>Low Stock - quantity under 5</span><strong>{lowStockCount}</strong></div>
        <div><span>Categories</span><strong>{categories.length}</strong></div>
      </div>

      <div className="inventory-tabs">
        {["products", "categories", "stock"].map((tab) => (
          <button
            key={tab}
            type="button"
            className={activeTab === tab ? "active" : ""}
            onClick={() => setActiveTab(tab)}
          >
            {tab === "stock" ? "Stock Movements" : tab}
          </button>
        ))}
      </div>

      {activeTab === "products" && (
        <div className="page-card inventory-panel">
          <div className="inventory-panel-header">
            <div>
              <h2>Products</h2>
              <p>Create products, manage prescription rules and filter stock.</p>
            </div>
            <button type="button" onClick={openCreateProduct}>
              Create Product
            </button>
          </div>

            <div className="inventory-filter-bar">
              <input
                value={filters.search}
                onChange={(event) => setFilters((prev) => ({ ...prev, search: event.target.value }))}
                placeholder="Search products..."
              />
              <select value={filters.categoryId} onChange={(event) => setFilters((prev) => ({ ...prev, categoryId: event.target.value }))}>
                <option value="">All categories</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>{category.name}</option>
                ))}
              </select>
              <select value={filters.status} onChange={(event) => setFilters((prev) => ({ ...prev, status: event.target.value }))}>
                <option value="ALL">All statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
              <select value={filters.prescription} onChange={(event) => setFilters((prev) => ({ ...prev, prescription: event.target.value }))}>
                <option value="all">All products</option>
                <option value="regular">Regular</option>
                <option value="required">Prescription-only</option>
              </select>
              <button type="button" onClick={applySearch}>Search</button>
            </div>

            <div className="inventory-product-list">
              {products.map((product) => (
                <div
                  key={product.id}
                  className={`inventory-product-card inventory-product-card-clickable ${
                    !product.isActive ? "inactive" : ""
                  }`}
                  onClick={() => setSelectedProductDetails(product)}
                >
                  <div>
                    <h3>{product.name}</h3>
                    <p className="inventory-product-description-clamp">
                      {product.description || "No description."}
                    </p>
                    <div className="inventory-badges">
                      <span>{product.category?.name || "No category"}</span>
                      <span>{Number(product.price).toFixed(2)} EUR</span>
                      <span>{product.stock} in stock</span>
                      {product.requiresPrescription && <span className="warning">Prescription</span>}
                    </div>
                  </div>
                  <div className="inventory-card-actions">
                    <div className="inventory-card-actions-main">
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          openEditProduct(product);
                        }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="secondary"
                        onClick={(event) => {
                          event.stopPropagation();
                          handleToggleProduct(product);
                        }}
                      >
                        {product.isActive ? "Deactivate" : "Activate"}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        openStockModal(product);
                      }}
                    >
                      Adjust Stock
                    </button>
                  </div>
                </div>
              ))}
            </div>
        </div>
      )}

      {activeTab === "categories" && (
        <div className="page-card inventory-panel">
          <div className="inventory-panel-header">
            <div>
              <h2>Categories</h2>
              <p>Group products so clients and staff can scan the catalog faster.</p>
            </div>
            <button type="button" onClick={openCreateCategory}>
              Create Category
            </button>
          </div>

          <div className="inventory-search-row">
            <input
              type="search"
              value={categorySearch}
              onChange={(event) => setCategorySearch(event.target.value)}
              placeholder="Search categories by name..."
            />
          </div>

            <div className="inventory-category-list">
              {filteredCategories.map((category) => (
                <button key={category.id} type="button" onClick={() => openEditCategory(category)}>
                  <strong>{category.name}</strong>
                  <span>{category.description || "No description"}</span>
                  <small>{category._count?.products || 0} products</small>
                </button>
              ))}
            </div>
        </div>
      )}

      {activeTab === "stock" && (
        <div className="page-card inventory-panel">
          <div className="inventory-panel-header">
            <div>
              <h2>Stock Movements History</h2>
              <p>Review every manual stock change and order-related movement.</p>
            </div>
          </div>

          <div className="inventory-search-row">
            <input
              type="search"
              value={movementSearch}
              onChange={(event) => setMovementSearch(event.target.value)}
              placeholder="Search movements by product name..."
            />
          </div>

          <div className="inventory-movement-list">
            {filteredMovements.map((movement) => (
              <div key={movement.id}>
                <strong>{movement.product?.name}</strong>
                <span className={`stock-movement-type ${movement.type.toLowerCase()}`}>
                  {movement.type} {movement.quantity}
                </span>
                <small>{movement.reason || "No reason"}</small>
                <small>{formatDateTime(movement.createdAt)}</small>
              </div>
            ))}
          </div>
        </div>
      )}

      {showStockModal && selectedStockProduct && (
        <div className="inventory-modal-overlay" onClick={closeStockModal}>
          <div
            className="inventory-modal-card inventory-modal-card-small"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="inventory-modal-header">
              <div>
                <h2>Adjust Stock</h2>
                <p>
                  {selectedStockProduct.name} currently has{" "}
                  {selectedStockProduct.stock} units in stock.
                </p>
              </div>
              <button type="button" onClick={closeStockModal}>x</button>
            </div>

            <form className="inventory-form" onSubmit={handleAdjustStock}>
              <label>
                Action
                <select name="type" value={stockForm.type} onChange={handleStockFormChange}>
                  <option value="IN">Add stock</option>
                  <option value="OUT">Remove stock</option>
                  <option value="ADJUSTMENT">Set exact stock</option>
                </select>
              </label>
              <label>
                Quantity
                <input
                  type="number"
                  min="0"
                  name="quantity"
                  value={stockForm.quantity}
                  onChange={handleStockFormChange}
                  required
                />
              </label>
              <label>
                Reason
                <input
                  name="reason"
                  value={stockForm.reason}
                  onChange={handleStockFormChange}
                  placeholder="Restock, correction, damaged item..."
                />
              </label>
              <div className="inventory-actions">
                <button type="submit">Apply Stock Change</button>
                <button type="button" className="secondary" onClick={closeStockModal}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedProductDetails && (
        <div
          className="inventory-modal-overlay"
          onClick={() => setSelectedProductDetails(null)}
        >
          <div
            className="inventory-modal-card"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="inventory-modal-header">
              <div>
                <h2>{selectedProductDetails.name}</h2>
                <p>{selectedProductDetails.category?.name || "No category"}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProductDetails(null)}
              >
                x
              </button>
            </div>

            <div className="inventory-product-detail-grid">
              <div>
                <span>Price</span>
                <strong>{Number(selectedProductDetails.price).toFixed(2)} EUR</strong>
              </div>
              <div>
                <span>Stock</span>
                <strong>{selectedProductDetails.stock} in stock</strong>
              </div>
              <div>
                <span>Status</span>
                <strong>{selectedProductDetails.isActive ? "Active" : "Inactive"}</strong>
              </div>
              <div>
                <span>Prescription</span>
                <strong>
                  {selectedProductDetails.requiresPrescription
                    ? "Prescription-only"
                    : "Regular product"}
                </strong>
              </div>
            </div>

            <section className="inventory-product-detail-description">
              <h3>Description</h3>
              <p>{selectedProductDetails.description || "No description."}</p>
            </section>
          </div>
        </div>
      )}

      {showProductModal && (
        <div className="inventory-modal-overlay" onClick={closeProductModal}>
          <div
            className="inventory-modal-card"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="inventory-modal-header">
              <div>
                <h2>{editingProduct ? "Edit Product" : "Create Product"}</h2>
                <p>
                  Set category, price, availability and prescription rules for
                  the shop.
                </p>
              </div>
              <button type="button" onClick={closeProductModal}>x</button>
            </div>

            <form className="inventory-form" onSubmit={handleSaveProduct}>
              <label>
                Category
                <select name="categoryId" value={productForm.categoryId} onChange={handleProductChange} required>
                  <option value="">Select category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </select>
              </label>
              <label>
                Name
                <input name="name" value={productForm.name} onChange={handleProductChange} required />
              </label>
              <label>
                Description
                <textarea name="description" value={productForm.description} onChange={handleProductChange} />
              </label>
              <div className="inventory-form-row">
                <label>
                  Price
                  <input type="number" step="0.01" min="0" name="price" value={productForm.price} onChange={handleProductChange} required />
                </label>
                {!editingProduct && (
                  <label>
                    Initial Stock
                    <input type="number" min="0" name="stock" value={productForm.stock} onChange={handleProductChange} />
                  </label>
                )}
              </div>
              <label className="inventory-check">
                <input type="checkbox" name="requiresPrescription" checked={productForm.requiresPrescription} onChange={handleProductChange} />
                Prescription-only product
              </label>
              <label className="inventory-check">
                <input type="checkbox" name="isActive" checked={productForm.isActive} onChange={handleProductChange} />
                Active
              </label>
              <div className="inventory-actions">
                <button type="submit" disabled={saving}>{saving ? "Saving..." : "Save Product"}</button>
                <button type="button" className="secondary" onClick={closeProductModal}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showCategoryModal && (
        <div className="inventory-modal-overlay" onClick={closeCategoryModal}>
          <div
            className="inventory-modal-card inventory-modal-card-small"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="inventory-modal-header">
              <div>
                <h2>{editingCategory ? "Edit Category" : "Create Category"}</h2>
                <p>Use categories to organize products in the shop.</p>
              </div>
              <button type="button" onClick={closeCategoryModal}>x</button>
            </div>

            <form className="inventory-form" onSubmit={handleSaveCategory}>
              <label>
                Name
                <input name="name" value={categoryForm.name} onChange={handleCategoryChange} required />
              </label>
              <label>
                Description
                <textarea name="description" value={categoryForm.description} onChange={handleCategoryChange} />
              </label>
              <div className="inventory-actions">
                <button type="submit" disabled={saving}>{saving ? "Saving..." : "Save Category"}</button>
                <button type="button" className="secondary" onClick={closeCategoryModal}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminInventoryPage;
