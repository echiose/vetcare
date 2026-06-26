import { useEffect, useState } from "react";
import api from "../api/axios";
import "./ClientShopPage.css";

const ClientOrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/inventory/orders");
      setOrders(response.data.data || []);
    } catch (error) {
      setError(error.response?.data?.message || "Failed to load orders");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  if (loading) {
    return (
      <div className="shop-page">
        <div className="page-card">
          <h1>My Orders</h1>
          <p>Loading orders...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="shop-page">
      <div className="page-card shop-hero">
        <div>
          <h1>My Orders</h1>
          <p>Track order status and review previous clinic shop purchases.</p>
        </div>
        <button type="button" onClick={fetchOrders}>Refresh</button>
      </div>

      {error && <p className="alert alert-error">{error}</p>}

      <section className="page-card shop-orders-panel">
        <div className="shop-orders-list">
          {orders.length === 0 ? (
            <p className="shop-empty">No orders yet.</p>
          ) : (
            orders.map((order) => (
              <div key={order.id} className="shop-order-card">
                <div>
                  <strong>Order #{order.id.slice(0, 8)}</strong>
                  <span>{order.items.map((item) => `${item.product.name} x${item.quantity}`).join(", ")}</span>
                </div>
                <div>
                  <span className={`shop-order-status ${order.status.toLowerCase()}`}>{order.status}</span>
                  <strong>{Number(order.totalPrice).toFixed(2)} EUR</strong>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
};

export default ClientOrdersPage;
