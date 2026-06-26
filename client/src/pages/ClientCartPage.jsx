import { useEffect, useState } from "react";
import api from "../api/axios";
import "./ClientShopPage.css";

const ClientCartPage = () => {
  const [cart, setCart] = useState({ items: [] });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const fetchCart = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/inventory/cart");
      setCart(response.data.data || { items: [] });
    } catch (error) {
      setError(error.response?.data?.message || "Failed to load cart");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCart();
  }, []);

  const handleUpdateQuantity = async (item, quantity) => {
    try {
      setBusy(item.id);
      setError("");

      await api.patch(`/inventory/cart/items/${item.id}`, {
        quantity: Number(quantity),
      });

      await fetchCart();
    } catch (error) {
      setError(error.response?.data?.message || "Failed to update quantity");
    } finally {
      setBusy("");
    }
  };

  const handleRemoveItem = async (itemId) => {
    try {
      setBusy(itemId);
      setError("");

      await api.delete(`/inventory/cart/items/${itemId}`);
      await fetchCart();
    } catch (error) {
      setError(error.response?.data?.message || "Failed to remove item");
    } finally {
      setBusy("");
    }
  };

  const handleCheckout = async () => {
    try {
      setBusy("checkout");
      setError("");
      setSuccessMessage("");

      await api.post("/inventory/orders/from-cart");

      setSuccessMessage("Order created successfully");
      await fetchCart();
    } catch (error) {
      setError(error.response?.data?.message || "Failed to create order");
    } finally {
      setBusy("");
    }
  };

  const cartTotal = (cart.items || []).reduce((sum, item) => {
    return sum + Number(item.product?.price || 0) * item.quantity;
  }, 0);

  if (loading) {
    return (
      <div className="shop-page">
        <div className="page-card">
          <h1>Cart</h1>
          <p>Loading cart...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="shop-page">
      <div className="page-card shop-hero">
        <div>
          <h1>Cart</h1>
          <p>Review products before creating an order.</p>
        </div>
        <button type="button" onClick={fetchCart}>Refresh</button>
      </div>

      {error && <p className="alert alert-error">{error}</p>}
      {successMessage && <p className="alert alert-success">{successMessage}</p>}

      <section className="page-card shop-cart-page-panel">
        {(cart.items || []).length === 0 ? (
          <p className="shop-empty">Your cart is empty.</p>
        ) : (
          <>
            <div className="shop-cart-list">
              {cart.items.map((item) => (
                <div key={item.id} className="shop-cart-item shop-cart-item-wide">
                  <div>
                    <strong>{item.product?.name}</strong>
                    <span>{Number(item.product?.price || 0).toFixed(2)} EUR</span>
                  </div>
                  <input
                    type="number"
                    min="1"
                    value={item.quantity}
                    disabled={busy === item.id}
                    onChange={(event) => handleUpdateQuantity(item, event.target.value)}
                  />
                  <button type="button" onClick={() => handleRemoveItem(item.id)}>Remove</button>
                </div>
              ))}
            </div>

            <div className="shop-cart-total">
              <span>Total</span>
              <strong>{cartTotal.toFixed(2)} EUR</strong>
            </div>

            <button type="button" disabled={busy === "checkout"} onClick={handleCheckout}>
              {busy === "checkout" ? "Creating..." : "Create Order"}
            </button>
          </>
        )}
      </section>
    </div>
  );
};

export default ClientCartPage;
