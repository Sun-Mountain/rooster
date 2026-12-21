import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined';
import ModalComponent from "@/components/.ui/Modal";
import { Close } from "@mui/icons-material";

import { useCartStore } from "@/providers/cart-provider";
import Button from '@/components/.ui/Button';
import { useState } from "react";

type SimulatedCheckoutOutcome = "success" | "failure";

const CartModal = () => {
  const { items, removeFromCart, clearCart } = useCartStore((state) => state);
  const [simulatedOutcome, setSimulatedOutcome] = useState<SimulatedCheckoutOutcome>("success");
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [checkoutMessage, setCheckoutMessage] = useState<{ type: "success" | "failure"; text: string } | null>(null);
  const CartBtn = <><ShoppingCartOutlinedIcon /></>;
  const isDevelopment = process.env.NODE_ENV === "development";

  const handleRemoveFromCart = (lineItemId: string) => {
    removeFromCart(lineItemId);
  };

  const totalPrice = items.reduce((total, item) => total + item.price * item.quantity, 0);

  const handleCheckout = async () => {
    if (!isDevelopment || items.length === 0 || isCheckingOut) return;

    setIsCheckingOut(true);
    setCheckoutMessage(null);
    try {
      const response = await fetch("/api/user/cart/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ outcome: simulatedOutcome, itemCount: items.length }),
      });
      const result = await response.json();

      if (response.ok && result.outcome === "success") {
        clearCart();
        setCheckoutMessage({ type: "success", text: result.message });
      } else if (result.outcome === "failure") {
        setCheckoutMessage({ type: "failure", text: result.error });
      } else {
        throw new Error(result.error || "Unable to complete checkout");
      }
    } catch (error) {
      setCheckoutMessage({
        type: "failure",
        text: error instanceof Error ? error.message : "Unable to complete checkout",
      });
    } finally {
      setIsCheckingOut(false);
    }
  }

  const checkoutBtn = items.length > 0 && isDevelopment ? (
    <Button onClick={handleCheckout} className="primary" disabled={isCheckingOut}>
      {isCheckingOut ? "Checking out..." : "Checkout"}
    </Button>
  ) : null;

  return (
    <>
      <ModalComponent
        ariaTitle="Your Cart"
        ariaDescription="View and manage the items in your cart"
        modalBtnContent={CartBtn}
        modalBtnClassName="transparent no-border"
        modalHeader={<h2>Your Cart</h2>}
        btnAction={checkoutBtn}
        reverseBtnOrder={true}
      >
        <div className="form-container modal-form cart-modal-content">
          {items.length > 0 ? (
            <>
              <ul>
                {items.map((item) => (
                  <li key={item.lineItemId} className="cart-item">
                    <div className="cart-item-details">
                      <span className="cart-item-name">{item.lineItem}</span>
                      <span className="cart-item-start-time">{item.instanceStartTime ? `Starts at: ${item.instanceStartTime}` : ''}</span>
                    </div>
                    <div className="cart-item-actions">
                      <div className="cart-item-price">
                        ${item.price.toFixed(2)}
                      </div>
                      <div>
                        <Button className="icon danger" onClick={() => handleRemoveFromCart(item.lineItemId)}>
                          <Close />
                        </Button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="cart-total">
                <span className="cart-total-label">Subtotal:</span> <span className="cart-total-amount">${totalPrice.toFixed(2)}</span>
              </div>
              {isDevelopment ? (
                <label className="cart-checkout-simulation">
                  Simulated checkout result
                  <select
                    value={simulatedOutcome}
                    onChange={(event) => {
                      const value = event.target.value;
                      if (value === "success" || value === "failure") {
                        setSimulatedOutcome(value);
                      }
                      setCheckoutMessage(null);
                    }}
                    disabled={isCheckingOut}
                  >
                    <option value="success">Successful checkout</option>
                    <option value="failure">Unsuccessful checkout</option>
                  </select>
                </label>
              ) : (
                <p className="cart-checkout-unavailable">Checkout is not configured in this environment.</p>
              )}
            </>
          ) : (
            <p>Your cart is empty.</p>
          )}
          {checkoutMessage && (
            <p className={`cart-checkout-message ${checkoutMessage.type}`} role={checkoutMessage.type === "failure" ? "alert" : "status"}>
              {checkoutMessage.text}
            </p>
          )}
        </div>
      </ModalComponent>
    </>
  );
};

export default CartModal;