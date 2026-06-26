import { useEffect, useState } from "react";
import api from "../api/axios";
import "./ClientShopPage.css";

const ReceptionInventoryPage = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [filters, setFilters] = useState({
    search: "",
    prescription: "all",
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams();
      if (filters.search) params.set("search", filters.search);
      if (selectedCategoryId) params.set("categoryId", selectedCategoryId);
      if (filters.prescription !== "all") {
        params.set("prescription", filters.prescription);
      }

      const [categoriesRes, productsRes] = await Promise.all([
        api.get("/inventory/categories"),
        api.get(`/inventory/products?${params.toString()}`),
      ]);

      setCategories(categoriesRes.data.data || []);
      setProducts(productsRes.data.data || []);
    } catch (error) {
      setError(error.response?.data?.message || "Failed to load inventory");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedCategoryId, filters.prescription]);

  const applySearch = () => fetchData();
  const selectedCategory = categories.find(
    (category) => category.id === selectedCategoryId
  );

  if (loading) {
    return (
      <div className="shop-page">
        <div className="page-card">
          <h1>Inventory / Products</h1>
          <p>Loading products...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="shop-page">
      <div className="page-card shop-hero">
        <div>
          <h1>Inventory / Products</h1>
          <p>View active products, categories and current stock availability.</p>
        </div>
        <button type="button" onClick={fetchData}>Refresh</button>
      </div>

      {error && <p className="alert alert-error">{error}</p>}

      <section className="page-card shop-products-panel">
        <div className="shop-filter-bar">
          <input
            value={filters.search}
            onChange={(event) =>
              setFilters((prev) => ({ ...prev, search: event.target.value }))
            }
            placeholder="Search products..."
          />
          <select
            value={filters.prescription}
            onChange={(event) =>
              setFilters((prev) => ({ ...prev, prescription: event.target.value }))
            }
          >
            <option value="all">All products</option>
            <option value="regular">Regular</option>
            <option value="required">Prescription-only</option>
          </select>
          <button type="button" onClick={applySearch}>Search</button>
        </div>

        <div className="shop-category-section">
          <div className="shop-section-heading">
            <h2>Categories</h2>
            <p>Select a category to view products below.</p>
          </div>

          <div className="shop-category-grid">
            <button
              type="button"
              className={`shop-category-card ${!selectedCategoryId ? "active" : ""}`}
              onClick={() => setSelectedCategoryId("")}
            >
              <strong>All Products</strong>
              <small>{products.length} shown</small>
            </button>

            {categories.map((category) => (
              <button
                key={category.id}
                type="button"
                className={`shop-category-card ${
                  selectedCategoryId === category.id ? "active" : ""
                }`}
                onClick={() => setSelectedCategoryId(category.id)}
              >
                <strong>{category.name}</strong>
                <small>{category._count?.products || 0} products</small>
              </button>
            ))}
          </div>
        </div>

        <div className="shop-section-heading">
          <h2>Products</h2>
          <p>
            {selectedCategory
              ? selectedCategory.description || "No description added for this category."
              : "All categories"}
          </p>
        </div>

        <div className="shop-products-grid">
          {products.map((product) => (
            <article
              key={product.id}
              className="shop-product-card reception-product-card"
              onClick={() => setSelectedProduct(product)}
            >
              <div className="shop-product-header">
                <div>
                  <h2>{product.name}</h2>
                  <span>{product.category?.name || "Product"}</span>
                </div>
                <strong>{Number(product.price).toFixed(2)} EUR</strong>
              </div>

              <p className="reception-product-description">
                {product.description || "No description added."}
              </p>

              <div className="shop-product-meta">
                <span>{product.stock} in stock</span>
                {product.requiresPrescription && (
                  <span className="locked">Prescription-only</span>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>

      {selectedProduct && (
        <div
          className="reception-product-modal-overlay"
          onClick={() => setSelectedProduct(null)}
        >
          <div
            className="reception-product-modal-card"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="reception-product-modal-header">
              <div>
                <h2>{selectedProduct.name}</h2>
                <p>{selectedProduct.category?.name || "Product"}</p>
              </div>
              <button type="button" onClick={() => setSelectedProduct(null)}>
                x
              </button>
            </div>

            <div className="reception-product-modal-details">
              <div>
                <span>Price</span>
                <strong>{Number(selectedProduct.price).toFixed(2)} EUR</strong>
              </div>
              <div>
                <span>Stock</span>
                <strong>{selectedProduct.stock} in stock</strong>
              </div>
              <div>
                <span>Prescription</span>
                <strong>
                  {selectedProduct.requiresPrescription
                    ? "Prescription-only"
                    : "Regular product"}
                </strong>
              </div>
            </div>

            <section className="reception-product-modal-description">
              <h3>Description</h3>
              <p>{selectedProduct.description || "No description added."}</p>
            </section>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReceptionInventoryPage;
