import { useEffect, useMemo, useState } from "react";
import api from "../api/axios";
import "./AdminOrdersPage.css";

const orderStatuses = ["NEW", "PROCESSING", "HANDED", "DELIVERED", "CANCELLED"];

const AdminOrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [owners, setOwners] = useState([]);
  const [products, setProducts] = useState([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [updatingOrderId, setUpdatingOrderId] = useState("");
  const [statusModalOrder, setStatusModalOrder] = useState(null);
  const [detailsOrder, setDetailsOrder] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createOrderForm, setCreateOrderForm] = useState({
    ownerId: "",
    items: [{ productId: "", quantity: 1 }],
  });
  const [ownerSearch, setOwnerSearch] = useState("");
  const [isOwnerSearchOpen, setIsOwnerSearchOpen] = useState(false);
  const [productSearchByRow, setProductSearchByRow] = useState({});
  const [openProductSearchRow, setOpenProductSearchRow] = useState(null);
  const [nextStatus, setNextStatus] = useState("NEW");
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError("");

      const [ordersRes, ownersRes, productsRes] = await Promise.all([
        api.get("/inventory/orders"),
        api.get("/owners"),
        api.get("/inventory/products?status=ACTIVE"),
      ]);

      setOrders(ordersRes.data.data || []);
      setOwners(ownersRes.data.data || []);
      setProducts(productsRes.data.data || []);
    } catch (error) {
      setError(error.response?.data?.message || "Failed to load orders");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleOrderStatus = async (orderId, status) => {
    try {
      setUpdatingOrderId(orderId);
      setError("");
      setSuccessMessage("");

      await api.patch(`/inventory/orders/${orderId}/status`, { status });

      setSuccessMessage("Order status updated and notification sent");
      closeStatusModal();
      await fetchOrders();
    } catch (error) {
      setError(error.response?.data?.message || "Failed to update order");
    } finally {
      setUpdatingOrderId("");
    }
  };

  const openStatusModal = (order) => {
    setStatusModalOrder(order);
    setNextStatus(order.status);
    setError("");
    setSuccessMessage("");
  };

  const closeStatusModal = () => {
    setStatusModalOrder(null);
    setNextStatus("NEW");
  };

  const openDetailsModal = (order) => {
    setDetailsOrder(order);
  };

  const closeDetailsModal = () => {
    setDetailsOrder(null);
  };

  const openCreateModal = () => {
    setCreateOrderForm({
      ownerId: "",
      items: [{ productId: "", quantity: 1 }],
    });
    setProductSearchByRow({});
    setOpenProductSearchRow(null);
    setOwnerSearch("");
    setIsOwnerSearchOpen(false);
    setError("");
    setSuccessMessage("");
    setShowCreateModal(true);
  };

  const closeCreateModal = () => {
    setShowCreateModal(false);
    setCreateOrderForm({
      ownerId: "",
      items: [{ productId: "", quantity: 1 }],
    });
    setProductSearchByRow({});
    setOpenProductSearchRow(null);
    setOwnerSearch("");
    setIsOwnerSearchOpen(false);
  };

  const handleOwnerSearchChange = (value) => {
    setOwnerSearch(value);
    setIsOwnerSearchOpen(true);
    setCreateOrderForm((prev) => ({
      ...prev,
      ownerId: "",
    }));
  };

  const handleSelectOwner = (owner) => {
    setCreateOrderForm((prev) => ({
      ...prev,
      ownerId: owner.id,
    }));
    setOwnerSearch(`${owner.user?.name || "Client"} (${owner.user?.email || "no email"})`);
    setIsOwnerSearchOpen(false);
  };

  const handleCreateItemChange = (index, field, value) => {
    setCreateOrderForm((prev) => ({
      ...prev,
      items: prev.items.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item
      ),
    }));
  };

  const handleProductSearchChange = (index, value) => {
    setOpenProductSearchRow(index);
    setProductSearchByRow((prev) => ({
      ...prev,
      [index]: value,
    }));

    handleCreateItemChange(index, "productId", "");
  };

  const handleSelectProduct = (index, product) => {
    handleCreateItemChange(index, "productId", product.id);
    setProductSearchByRow((prev) => ({
      ...prev,
      [index]: product.name,
    }));
    setOpenProductSearchRow(null);
  };

  const addCreateItem = () => {
    setCreateOrderForm((prev) => ({
      ...prev,
      items: [...prev.items, { productId: "", quantity: 1 }],
    }));
  };

  const removeCreateItem = (index) => {
    setCreateOrderForm((prev) => ({
      ...prev,
      items:
        prev.items.length === 1
          ? prev.items
          : prev.items.filter((_, itemIndex) => itemIndex !== index),
    }));
    setProductSearchByRow((prev) => {
      const next = {};

      Object.entries(prev).forEach(([rowIndex, value]) => {
        const numericIndex = Number(rowIndex);

        if (numericIndex < index) {
          next[numericIndex] = value;
        } else if (numericIndex > index) {
          next[numericIndex - 1] = value;
        }
      });

      return next;
    });
  };

  const handleCreateOrder = async (event) => {
    event.preventDefault();

    try {
      setError("");
      setSuccessMessage("");
      setUpdatingOrderId("create");

      await api.post("/inventory/orders", {
        ownerId: createOrderForm.ownerId,
        items: createOrderForm.items.map((item) => ({
          productId: item.productId,
          quantity: Number(item.quantity),
        })),
      });

      setSuccessMessage("Order created successfully");
      closeCreateModal();
      await fetchOrders();
    } catch (error) {
      setError(error.response?.data?.message || "Failed to create order");
    } finally {
      setUpdatingOrderId("");
    }
  };

  const filteredOrders = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesStatus =
        statusFilter === "ALL" || order.status === statusFilter;

      if (!matchesStatus) return false;
      if (!query) return true;

      const searchable = [
        order.id,
        order.owner?.user?.name,
        order.owner?.user?.email,
        ...(order.items || []).map((item) => item.product?.name),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchable.includes(query);
    });
  }, [orders, searchQuery, statusFilter]);

  const statusCounts = orders.reduce(
    (counts, order) => ({
      ...counts,
      [order.status]: (counts[order.status] || 0) + 1,
    }),
    {}
  );

  const totalRevenue = orders
    .filter((order) => order.status !== "CANCELLED")
    .reduce((sum, order) => sum + Number(order.totalPrice || 0), 0);

  if (loading) {
    return (
      <div className="admin-orders-page">
        <div className="page-card">
          <h1>Orders</h1>
          <p>Loading orders...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-orders-page">
      <div className="page-card admin-orders-hero">
        <div>
          <h1>Orders</h1>
          <p>Review client orders, change statuses and notify owners.</p>
        </div>
        <div className="admin-orders-hero-actions">
          <button type="button" onClick={openCreateModal}>Create Order</button>
          <button type="button" onClick={fetchOrders}>Refresh</button>
        </div>
      </div>

      {error && <p className="alert alert-error">{error}</p>}
      {successMessage && <p className="alert alert-success">{successMessage}</p>}

      <div className="admin-orders-stats">
        <div><span>Total Orders</span><strong>{orders.length}</strong></div>
        <div><span>Active Orders</span><strong>{orders.filter((order) => !["DELIVERED", "CANCELLED"].includes(order.status)).length}</strong></div>
        <div><span>Delivered</span><strong>{statusCounts.DELIVERED || 0}</strong></div>
        <div><span>Revenue</span><strong>{totalRevenue.toFixed(2)} EUR</strong></div>
      </div>

      <div className="page-card admin-orders-panel">
        <div className="admin-orders-toolbar">
          <input
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search by order, client or product..."
          />
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="ALL">All statuses</option>
            {orderStatuses.map((status) => (
              <option key={status} value={status}>
                {status} ({statusCounts[status] || 0})
              </option>
            ))}
          </select>
        </div>

        {filteredOrders.length === 0 ? (
          <div className="admin-orders-empty">
            <h2>No orders found</h2>
            <p>Try another status or search query.</p>
          </div>
        ) : (
          <div className="admin-orders-list">
            {filteredOrders.map((order) => (
              <article
                key={order.id}
                className="admin-order-card"
                onClick={() => openDetailsModal(order)}
              >
                <div className="admin-order-main">
                  <div>
                    <h2>Order #{order.id.slice(0, 8)}</h2>
                    <p>{order.owner?.user?.name} | {order.owner?.user?.email}</p>
                  </div>
                  <span className={`admin-order-status ${order.status.toLowerCase()}`}>
                    {order.status}
                  </span>
                </div>

                <div className="admin-order-footer">
                  <span>{(order.items || []).length} products</span>
                  <strong>{Number(order.totalPrice).toFixed(2)} EUR</strong>
                  <button
                    type="button"
                    disabled={updatingOrderId === order.id}
                    onClick={(event) => {
                      event.stopPropagation();
                      openStatusModal(order);
                    }}
                  >
                    Change Status
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {statusModalOrder && (
        <div className="admin-order-modal-overlay" onClick={closeStatusModal}>
          <div
            className="admin-order-modal-card"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="admin-order-modal-header">
              <div>
                <h2>Change Status</h2>
                <p>Order #{statusModalOrder.id.slice(0, 8)}</p>
              </div>
              <button type="button" onClick={closeStatusModal}>x</button>
            </div>

            <div className="admin-order-status-options">
              {orderStatuses.map((status) => (
                <button
                  key={status}
                  type="button"
                  className={`admin-order-status-option ${
                    nextStatus === status ? "active" : ""
                  }`}
                  onClick={() => setNextStatus(status)}
                >
                  <span className={`admin-order-status ${status.toLowerCase()}`}>
                    {status}
                  </span>
                </button>
              ))}
            </div>

            <div className="admin-order-modal-actions">
              <button
                type="button"
                disabled={updatingOrderId === statusModalOrder.id}
                onClick={() => handleOrderStatus(statusModalOrder.id, nextStatus)}
              >
                {updatingOrderId === statusModalOrder.id
                  ? "Saving..."
                  : "Save Status"}
              </button>
              <button type="button" className="secondary" onClick={closeStatusModal}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {detailsOrder && (
        <div className="admin-order-modal-overlay" onClick={closeDetailsModal}>
          <div
            className="admin-order-modal-card admin-order-details-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="admin-order-modal-header">
              <div>
                <h2>Order Details</h2>
                <p>Order #{detailsOrder.id.slice(0, 8)}</p>
              </div>
              <button type="button" onClick={closeDetailsModal}>x</button>
            </div>

            <div className="admin-order-details-grid">
              <section>
                <h3>Client</h3>
                <p><strong>Name:</strong> {detailsOrder.owner?.user?.name || "-"}</p>
                <p><strong>Email:</strong> {detailsOrder.owner?.user?.email || "-"}</p>
                <p><strong>Phone:</strong> {detailsOrder.owner?.user?.phone || "-"}</p>
                <p><strong>Address:</strong> {detailsOrder.owner?.address || "-"}</p>
              </section>

              <section>
                <h3>Order</h3>
                <p>
                  <strong>Status:</strong>{" "}
                  <span className={`admin-order-status ${detailsOrder.status.toLowerCase()}`}>
                    {detailsOrder.status}
                  </span>
                </p>
                <p><strong>Total:</strong> {Number(detailsOrder.totalPrice).toFixed(2)} EUR</p>
              </section>
            </div>

            <section className="admin-order-details-items">
              <h3>Products</h3>
              {(detailsOrder.items || []).map((item) => (
                <div key={item.id}>
                  <div>
                    <strong>{item.product?.name || "Product"}</strong>
                    <span>{item.product?.category?.name || "No category"}</span>
                  </div>
                  <span>{item.quantity} x {Number(item.price).toFixed(2)} EUR</span>
                  <strong>{(item.quantity * Number(item.price)).toFixed(2)} EUR</strong>
                </div>
              ))}
            </section>
          </div>
        </div>
      )}

      {showCreateModal && (
        <div className="admin-order-modal-overlay" onClick={closeCreateModal}>
          <div
            className="admin-order-modal-card admin-order-details-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="admin-order-modal-header">
              <div>
                <h2>Create Order</h2>
                <p>Select a client and products to create an order manually.</p>
              </div>
              <button type="button" onClick={closeCreateModal}>x</button>
            </div>

            <form className="admin-create-order-form" onSubmit={handleCreateOrder}>
              <label>
                Client
                <div
                  className="admin-product-search"
                  onBlur={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget)) {
                      setIsOwnerSearchOpen(false);
                    }
                  }}
                >
                  <input
                    type="search"
                    value={ownerSearch}
                    onChange={(event) => handleOwnerSearchChange(event.target.value)}
                    onFocus={() => setIsOwnerSearchOpen(true)}
                    placeholder="Search client..."
                    required={!createOrderForm.ownerId}
                  />

                  {isOwnerSearchOpen && !createOrderForm.ownerId && (
                    <div className="admin-product-search-menu">
                      {owners
                        .filter((owner) => {
                          const query = ownerSearch.trim().toLowerCase();

                          if (!query) return true;

                          return [
                            owner.user?.name,
                            owner.user?.email,
                            owner.user?.phone,
                            owner.address,
                          ]
                            .filter(Boolean)
                            .join(" ")
                            .toLowerCase()
                            .includes(query);
                        })
                        .slice(0, 8)
                        .map((owner) => (
                          <button
                            key={owner.id}
                            type="button"
                            tabIndex={0}
                            onClick={() => handleSelectOwner(owner)}
                          >
                            <span>{owner.user?.name || "Client"}</span>
                            <small>{owner.user?.email || "no email"}</small>
                          </button>
                        ))}
                    </div>
                  )}
                </div>
              </label>

              <div className="admin-create-order-items">
                <div className="admin-create-order-items-header">
                  <h3>Products</h3>
                  <button type="button" onClick={addCreateItem}>Add Product</button>
                </div>

                {createOrderForm.items.map((item, index) => (
                  <div key={index} className="admin-create-order-item">
                    <div
                      className="admin-product-search"
                      onBlur={(event) => {
                        if (!event.currentTarget.contains(event.relatedTarget)) {
                          setOpenProductSearchRow(null);
                        }
                      }}
                    >
                      <input
                        type="search"
                        value={
                          productSearchByRow[index] ??
                          products.find((product) => product.id === item.productId)
                            ?.name ??
                          ""
                        }
                        onChange={(event) =>
                          handleProductSearchChange(index, event.target.value)
                        }
                        onFocus={() => setOpenProductSearchRow(index)}
                        placeholder="Search product..."
                        required={!item.productId}
                      />

                      {openProductSearchRow === index && !item.productId && (
                        <div className="admin-product-search-menu">
                          {products
                            .filter((product) => {
                              const query = (productSearchByRow[index] || "")
                                .trim()
                                .toLowerCase();

                              if (!query) return true;

                              return [
                                product.name,
                                product.category?.name,
                                product.description,
                              ]
                                .filter(Boolean)
                                .join(" ")
                                .toLowerCase()
                                .includes(query);
                            })
                            .slice(0, 8)
                            .map((product) => (
                              <button
                                key={product.id}
                                type="button"
                                tabIndex={0}
                                onClick={() => handleSelectProduct(index, product)}
                              >
                                <span>{product.name}</span>
                                <small>
                                  {Number(product.price).toFixed(2)} EUR |{" "}
                                  {product.stock} left
                                </small>
                              </button>
                            ))}
                        </div>
                      )}
                    </div>
                    <input
                      type="number"
                      min="1"
                      value={item.quantity}
                      onChange={(event) => handleCreateItemChange(index, "quantity", event.target.value)}
                      required
                    />
                    <button type="button" onClick={() => removeCreateItem(index)}>
                      Remove
                    </button>
                  </div>
                ))}
              </div>

              <div className="admin-order-modal-actions">
                <button type="submit" disabled={updatingOrderId === "create"}>
                  {updatingOrderId === "create" ? "Creating..." : "Create Order"}
                </button>
                <button type="button" className="secondary" onClick={closeCreateModal}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminOrdersPage;
