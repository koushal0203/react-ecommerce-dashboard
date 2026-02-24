const { useEffect, useMemo, useState } = React;

const API_URL = "https://fakestoreapi.com/products";
const CART_KEY = "product_listing_cart_v2_react";

function capitalize(value) {
  return String(value)
    .split(" ")
    .map((v) => v.charAt(0).toUpperCase() + v.slice(1))
    .join(" ");
}

function loadCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && Number(item.id) > 0 && Number(item.price) >= 0)
      .map((item) => ({
        id: Number(item.id),
        title: String(item.title || "Untitled Product"),
        price: Number(item.price),
        qty: Math.max(1, Number(item.qty) || 1)
      }));
  } catch {
    return [];
  }
}

function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

function ProductCard({ product, onDetails, onAddToCart }) {
  return (
    <article className="card">
      <img src={product.image} alt={product.title} loading="lazy" />
      <h3>{product.title}</h3>
      <div className="muted">{capitalize(product.category)}</div>
      <div className="price">${Number(product.price).toFixed(2)}</div>
      <div className="card-actions">
        <button className="btn-ghost" type="button" onClick={() => onDetails(product)}>
          Details
        </button>
        <button className="btn-primary" type="button" onClick={() => onAddToCart(product)}>
          Add to Cart
        </button>
      </div>
    </article>
  );
}

function ProductList({ products, onDetails, onAddToCart }) {
  if (!products.length) {
    return <p className="muted">No matching products found.</p>;
  }

  return (
    <>
      {products.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          onDetails={onDetails}
          onAddToCart={onAddToCart}
        />
      ))}
    </>
  );
}

function CartItem({ item, onQty, onRemove }) {
  return (
    <div className="cart-row">
      <div>
        <strong>{item.title}</strong>
        <div className="muted cart-meta">${Number(item.price).toFixed(2)} each</div>
        <div className="qty-controls">
          <button className="qty-btn" type="button" onClick={() => onQty(item.id, "dec")}>
            -
          </button>
          <span className="qty-pill">{item.qty}</span>
          <button className="qty-btn" type="button" onClick={() => onQty(item.id, "inc")}>
            +
          </button>
        </div>
      </div>
      <button className="remove-btn" type="button" onClick={() => onRemove(item.id)}>
        Remove
      </button>
    </div>
  );
}

function Cart({ isOpen, cart, onClose, onQty, onRemove }) {
  const total = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.qty, 0),
    [cart]
  );

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <button className="close-btn" type="button" aria-label="Close cart" onClick={onClose}>
          x
        </button>
        <h2>Your Cart</h2>
        {!cart.length ? (
          <p className="muted">Your cart is empty.</p>
        ) : (
          <>
            {cart.map((item) => (
              <CartItem key={item.id} item={item} onQty={onQty} onRemove={onRemove} />
            ))}
            <p className="price cart-total">Total: ${total.toFixed(2)}</p>
          </>
        )}
      </div>
    </div>
  );
}

function ProductDetailsModal({ product, onClose, onAddToCart }) {
  if (!product) return null;

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <button className="close-btn" type="button" aria-label="Close details" onClick={onClose}>
          x
        </button>
        <div className="details">
          <img src={product.image} alt={product.title} />
          <div>
            <h2>{product.title}</h2>
            <p className="muted">{capitalize(product.category)}</p>
            <p>{product.description}</p>
            <p className="price">${Number(product.price).toFixed(2)}</p>
            <button className="btn-primary" type="button" onClick={() => onAddToCart(product)}>
              Add to Cart
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function App() {
  const [products, setProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [category, setCategory] = useState("all");
  const [sortBy, setSortBy] = useState("default");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [cart, setCart] = useState(loadCart);

  useEffect(() => {
    let isMounted = true;
    async function fetchProducts() {
      setLoading(true);
      setError("");
      try {
        const res = await fetch(API_URL);
        if (!res.ok) {
          throw new Error(`Request failed: ${res.status}`);
        }
        const data = await res.json();
        if (isMounted) {
          setProducts(data);
        }
      } catch (err) {
        if (isMounted) {
          setError(`Could not load products. Please refresh. (${err.message})`);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }
    fetchProducts();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    saveCart(cart);
  }, [cart]);

  useEffect(() => {
    function onEsc(e) {
      if (e.key !== "Escape") return;
      setSelectedProduct(null);
      setIsCartOpen(false);
    }
    document.addEventListener("keydown", onEsc);
    return () => document.removeEventListener("keydown", onEsc);
  }, []);

  const categories = useMemo(
    () => ["all", ...new Set(products.map((p) => p.category))],
    [products]
  );

  const filteredProducts = useMemo(() => {
    let list = [...products];
    if (category !== "all") {
      list = list.filter((p) => p.category === category);
    }
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(term) ||
          p.description.toLowerCase().includes(term)
      );
    }
    if (sortBy === "price-asc") {
      list.sort((a, b) => a.price - b.price);
    }
    return list;
  }, [products, category, searchTerm, sortBy]);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.qty, 0),
    [cart]
  );

  function addToCart(product) {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [
        ...prev,
        {
          id: product.id,
          title: product.title,
          price: product.price,
          qty: 1
        }
      ];
    });
  }

  function updateCartQty(id, op) {
    setCart((prev) => {
      const target = prev.find((item) => item.id === id);
      if (!target) return prev;
      if (op === "inc") {
        return prev.map((item) =>
          item.id === id ? { ...item, qty: item.qty + 1 } : item
        );
      }
      if (op === "dec") {
        if (target.qty <= 1) {
          return prev.filter((item) => item.id !== id);
        }
        return prev.map((item) =>
          item.id === id ? { ...item, qty: item.qty - 1 } : item
        );
      }
      return prev;
    });
  }

  function removeFromCart(id) {
    setCart((prev) => prev.filter((item) => item.id !== id));
  }

  return (
    <>
      <header className="topbar">
        <div>
          <h1>Storefront</h1>
          <p className="topbar-subtitle">Discover products that match your style</p>
        </div>
        <button
          id="cartButton"
          className="cart-btn"
          type="button"
          aria-label="Open cart"
          onClick={() => setIsCartOpen(true)}
        >
          Cart
          <span id="cartCount" className="cart-badge">
            {cartCount}
          </span>
        </button>
      </header>

      <main className="container">
        <section className="controls">
          <input
            type="search"
            placeholder="Search products..."
            aria-label="Search products"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />

          <select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === "all" ? "All Categories" : capitalize(cat)}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort by price"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="default">Sort</option>
            <option value="price-asc">Price: Low to High</option>
          </select>
        </section>

        <section className="status-area">
          {loading && (
            <div className="loading" aria-live="polite">
              <span className="spinner" aria-hidden="true"></span>
              <span>Loading products...</span>
            </div>
          )}
          {error && <div className="error" role="alert">{error}</div>}
        </section>

        <section className="grid" aria-live="polite">
          {!loading && !error && (
            <ProductList
              products={filteredProducts}
              onDetails={setSelectedProduct}
              onAddToCart={addToCart}
            />
          )}
        </section>
      </main>

      <ProductDetailsModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={addToCart}
      />

      <Cart
        isOpen={isCartOpen}
        cart={cart}
        onClose={() => setIsCartOpen(false)}
        onQty={updateCartQty}
        onRemove={removeFromCart}
      />
    </>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);

