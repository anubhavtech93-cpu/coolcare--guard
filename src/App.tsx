import { useEffect, useState } from 'react';
import { PRODUCTS, type Product, type ProductCategory } from './data/products';
import {
  addItemToCart,
  calculateCartSummary,
  CART_STORAGE_KEY,
  deserializeCart,
  removeItemFromCart,
  serializeCart,
  updateItemQuantity,
  type CartItem,
  type CatalogFilter,
} from './utils/commerce';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { AiAdvisorSection } from './components/AiAdvisorSection';
import { Hardware3DShowcase } from './components/Hardware3DShowcase';
import { ShopSection } from './components/ShopSection';
import { ServicesSection } from './components/ServicesSection';
import { FounderSection } from './components/FounderSection';
import { ContactSection } from './components/ContactSection';
import { CartDrawer } from './components/CartDrawer';
import { FloatingCartButton } from './components/FloatingCartButton';
import { Footer } from './components/Footer';

function loadInitialCart(): CartItem[] {
  if (typeof window === 'undefined') return [];
  return deserializeCart(window.localStorage.getItem(CART_STORAGE_KEY), PRODUCTS);
}

export default function App() {
  const [heroTab, setHeroTab] = useState<ProductCategory>('AC');
  const [shopFilter, setShopFilter] = useState<CatalogFilter>('All');
  const [cartItems, setCartItems] = useState<CartItem[]>(loadInitialCart);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [enquiryTopic, setEnquiryTopic] = useState<string | undefined>(undefined);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, serializeCart(cartItems));
    } catch {
      // Ignore storage quota errors
    }
  }, [cartItems]);

  const cartSummary = calculateCartSummary(cartItems);

  const handleBrowseCategory = (category: ProductCategory) => {
    setShopFilter(category);
    const shopEl = document.getElementById('shop');
    if (shopEl) {
      shopEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleAddToCart = (product: Product) => {
    setCartItems((prev) => addItemToCart(prev, product));
  };

  const handleUpdateQuantity = (productId: string, delta: number) => {
    setCartItems((prev) => updateItemQuantity(prev, productId, delta));
  };

  const handleRemoveItem = (productId: string) => {
    setCartItems((prev) => removeItemFromCart(prev, productId));
  };

  const handleClearCart = () => {
    setCartItems([]);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#091838] text-[#F8FAFC]">
      <Header
        cartItemCount={cartSummary.itemCount}
        onOpenCart={() => setIsCartOpen(true)}
      />

      <main className="flex-1">
        <HeroSection
          activeTab={heroTab}
          onSelectTab={setHeroTab}
          onBrowseCategory={handleBrowseCategory}
        />

        <AiAdvisorSection onAddToCart={handleAddToCart} />

        <Hardware3DShowcase onAddToCart={handleAddToCart} />

        <ShopSection
          activeFilter={shopFilter}
          onChangeFilter={setShopFilter}
          onAddToCart={handleAddToCart}
        />

        <ServicesSection onSelectEnquiryTopic={setEnquiryTopic} />

        <FounderSection />

        <ContactSection preselectedTopic={enquiryTopic} />
      </main>

      <Footer />

      <FloatingCartButton
        itemCount={cartSummary.itemCount}
        subtotal={cartSummary.subtotal}
        isCartOpen={isCartOpen}
        onOpenCart={() => setIsCartOpen(true)}
      />

      <CartDrawer
        isOpen={isCartOpen}
        items={cartItems}
        onClose={() => setIsCartOpen(false)}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
      />
    </div>
  );
}
