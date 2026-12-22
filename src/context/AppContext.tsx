import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Category, Product, Testimonial, BlogPost, Lead, LeadMagnet, AdminTab, VipPack } from '../types';
import { useAuth } from './AuthContext';
import { api } from '../services/api';
import {
  subscribeProducts,
  saveProductToFirestore,
  deleteProductFromFirestore,
  subscribeCategories,
  saveCategoryToFirestore,
  deleteCategoryFromFirestore,
  subscribeLeadMagnets,
  saveLeadMagnetToFirestore,
  deleteLeadMagnetFromFirestore,
  subscribeLeads,
  getLeadsFromFirestore,
  createLeadInFirestore,
  updateLeadInFirestore,
  deleteLeadFromFirestore,
  subscribeTestimonials,
  saveTestimonialToFirestore,
  deleteTestimonialFromFirestore,
  subscribeBlogPosts,
  saveBlogPostToFirestore,
  deleteBlogPostFromFirestore,
  subscribeSettings,
  saveSettingToFirestore,
  subscribeVipPack,
  saveVipPackToFirestore,
  deleteVipPackFromFirestore,
} from '../services/firestoreService';

interface Toast {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface AppContextType {
  // Navigation & routing
  currentPath: string;
  navigateTo: (path: string) => void;
  activeAdminTab: AdminTab;
  setActiveAdminTab: (tab: AdminTab) => void;

  // Loading state
  isLoading: boolean;
  refreshData: () => Promise<void>;

  // Toast notifications (replacing window.alert)
  toasts: Toast[];
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  removeToast: (id: string) => void;

  // Categories management (Database CRUD)
  categories: Category[];
  addCategory: (category: Partial<Category>) => Promise<Category>;
  updateCategory: (id: string, updates: Partial<Category>) => Promise<Category>;
  toggleCategoryStatus: (id: string) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;

  // Products management (Database CRUD)
  products: Product[];
  addProduct: (product: Partial<Product>) => Promise<Product>;
  updateProduct: (id: string, updates: Partial<Product>) => Promise<Product>;
  toggleProductActive: (id: string) => Promise<void>;
  toggleProductBestSeller: (id: string) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;

  // Testimonials
  testimonials: Testimonial[];
  addTestimonial: (testimonial: Partial<Testimonial>) => Promise<Testimonial>;
  updateTestimonial: (id: string, updates: Partial<Testimonial>) => Promise<Testimonial>;
  toggleTestimonialStatus: (id: string) => Promise<void>;
  deleteTestimonial: (id: string) => Promise<void>;

  // Blog posts
  blogPosts: BlogPost[];
  addBlogPost: (post: Partial<BlogPost>) => Promise<BlogPost>;
  updateBlogPost: (id: string, updates: Partial<BlogPost>) => Promise<BlogPost>;
  toggleBlogPostStatus: (id: string) => Promise<void>;
  deleteBlogPost: (id: string) => Promise<void>;

  // Leads
  leads: Lead[];
  isLoadingLeads: boolean;
  leadsError: string | null;
  refreshLeads: () => Promise<void>;
  updateLeadStatus: (id: string, status: Lead['status']) => void;
  updateLeadData: (id: string, updates: Partial<Lead>) => Promise<void>;
  addLead: (lead: any) => Promise<{ success: boolean; download_url?: string; lead?: Lead }>;
  deleteLead: (id: string) => Promise<void>;

  // Lead Magnets
  leadMagnets: LeadMagnet[];
  toggleLeadMagnetStatus: (id: string) => Promise<void>;
  addLeadMagnet: (lm: any) => Promise<LeadMagnet>;
  updateLeadMagnet: (id: string, updates: Partial<LeadMagnet>) => Promise<LeadMagnet>;
  deleteLeadMagnet: (id: string) => Promise<void>;

  // Settings (including WhatsApp number from Admin settings)
  settings: Record<string, string>;
  updateSettings: (newSettings: Record<string, string>) => Promise<Record<string, string>>;

  // Pack VIP
  vipPack: VipPack | null;
  updateVipPack: (data: Partial<VipPack>) => Promise<VipPack>;
  toggleVipPackActive: () => Promise<VipPack | null>;
  deleteVipPack: () => Promise<void>;

  // Audio preview modal / quick listen
  activePreviewProduct: Product | null;
  setActivePreviewProduct: (product: Product | null) => void;

  // Category filter for public page
  selectedCategoryFilter: string;
  setSelectedCategoryFilter: (catId: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Sync initial route with window.location.pathname
  const [currentPath, setCurrentPath] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return window.location.pathname || '/';
    }
    return '/';
  });

  const [activeAdminTab, setActiveAdminTab] = useState<AdminTab>('dashboard');
  const [isLoading, setIsLoading] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = `toast-${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Handle browser back/forward buttons
  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname || '/');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = (path: string) => {
    setCurrentPath(path);
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', path);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Authentication state for RBAC permissions
  const { isAdmin } = useAuth();

  // State initialized with robust initial data (no localStorage dependency)
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [blogPosts, setBlogPosts] = useState<BlogPost[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [isLoadingLeads, setIsLoadingLeads] = useState<boolean>(true);
  const [leadsError, setLeadsError] = useState<string | null>(null);
  const [leadMagnets, setLeadMagnets] = useState<LeadMagnet[]>([]);
  const [activePreviewProduct, setActivePreviewProduct] = useState<Product | null>(null);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');
  const [vipPack, setVipPack] = useState<VipPack | null>(null);
  const [settings, setSettings] = useState<Record<string, string>>({
    whatsapp_number: '',
    platform_name: 'VISION BOOKS',
    tagline: 'Bibliothèque professionnelle de livres audio',
    support_email: 'contact@visionbooks.audio',
    currency: 'EUR',
  });

  // Firestore listeners are the sole source of persisted application data.
  const refreshData = useCallback(async () => {
    // Firestore onSnapshot subscriptions refresh data automatically.
    return Promise.resolve();
  }, []);

  // FIRESTORE REAL-TIME SYNCHRONIZATION & PERSISTENCE
  useEffect(() => {
    // Firestore starts empty by design. Never auto-insert demo catalogue data.

    // 2. Real-time Firestore Listeners
    let unsubProds = () => {};
    let unsubCats = () => {};
    let catalogRequestCancelled = false;

    const useSupabaseDemoCatalog =
      import.meta.env.VITE_SUPABASE_CATALOG_ENABLED === 'true' && !isAdmin;

    if (useSupabaseDemoCatalog) {
      fetch('/api/catalog', { method: 'GET', headers: { Accept: 'application/json' } })
        .then(async (response) => {
          if (!response.ok) throw new Error(`Catalogue Supabase indisponible (${response.status}).`);
          return response.json();
        })
        .then((data) => {
          if (catalogRequestCancelled) return;
          if (!Array.isArray(data.categories) || !Array.isArray(data.products) || data.source !== 'supabase') {
            throw new Error('Format de catalogue Supabase invalide.');
          }
          setCategories(data.categories);
          setProducts(data.products);
        })
        .catch((error) => {
          console.error('[Supabase] Catalogue Preview indisponible, retour à Firebase :', error);
          if (catalogRequestCancelled) return;
          unsubProds = subscribeProducts((items) => setProducts(items), false);
          unsubCats = subscribeCategories((items) => setCategories(items), false);
        });
    } else {
      unsubProds = subscribeProducts((items) => {
        setProducts(items);
      }, isAdmin);

      unsubCats = subscribeCategories((items) => {
        setCategories(items);
      }, isAdmin);
    }

    let unsubLms = () => {};
    let leadMagnetsRequestCancelled = false;
    const useSupabaseDemoLeadMagnets =
      import.meta.env.VITE_SUPABASE_CATALOG_ENABLED === 'true' && !isAdmin;

    if (isAdmin) {
      // Keep the complete admin workflow and real-time edits on Firebase for now.
      unsubLms = subscribeLeadMagnets((items) => setLeadMagnets(items), true);
    } else if (useSupabaseDemoLeadMagnets) {
      fetch('/api/lead-magnets', { method: 'GET', headers: { Accept: 'application/json' } })
        .then(async (response) => {
          if (!response.ok) throw new Error(`Lead Magnets Supabase indisponibles (${response.status}).`);
          return response.json();
        })
        .then((data) => {
          if (leadMagnetsRequestCancelled) return;
          if (!Array.isArray(data.leadMagnets) || data.source !== 'supabase') {
            throw new Error('Format Lead Magnets Supabase invalide.');
          }
          setLeadMagnets(data.leadMagnets);
        })
        .catch((error) => {
          console.error('[Supabase] Lead Magnets Preview indisponibles, retour à Firebase :', error);
          if (leadMagnetsRequestCancelled) return;
          unsubLms = subscribeLeadMagnets((items) => setLeadMagnets(items), false);
        });
    } else {
      unsubLms = subscribeLeadMagnets((items) => setLeadMagnets(items), false);
    }

    const unsubTestis = subscribeTestimonials((items) => {
      setTestimonials(items);
    }, isAdmin);

    const unsubBlog = subscribeBlogPosts((items) => {
      setBlogPosts(items);
    }, isAdmin);

    const unsubSettings = subscribeSettings((map) => {
      setSettings((prev) => ({ ...prev, ...map }));
    });

    const unsubVip = subscribeVipPack((vip) => {
      setVipPack(vip || null);
    });

    let unsubLeads = () => {};
    if (isAdmin) {
      setIsLoadingLeads(true);
      setLeadsError(null);
      unsubLeads = subscribeLeads(
        async (items) => {
          setLeads(items);
          setIsLoadingLeads(false);
          setLeadsError(null);

          // Empty Firestore leads collection is a valid empty state.
        },
        (err) => {
          console.error('[Firestore] subscribeLeads error:', err);
          setLeadsError('Erreur de lecture Firestore : permissions insuffisantes ou réseau.');
          setIsLoadingLeads(false);
        }
      );
    } else {
      setIsLoadingLeads(false);
    }

    // Firestore listeners provide the initial data and live updates.

    return () => {
      catalogRequestCancelled = true;
      leadMagnetsRequestCancelled = true;
      unsubProds();
      unsubCats();
      unsubLms();
      unsubTestis();
      unsubBlog();
      unsubSettings();
      unsubVip();
      unsubLeads();
    };
  }, [isAdmin, refreshData]);

  // Explicit Firestore leads refresh function for /admin -> Leads
  const refreshLeads = useCallback(async () => {
    if (!isAdmin) {
      setIsLoadingLeads(false);
      return;
    }
    setIsLoadingLeads(true);
    setLeadsError(null);
    try {
      const items = await getLeadsFromFirestore();
      setLeads(items);
    } catch (err: any) {
      console.error('Failed to load leads from Firestore:', err);
      setLeadsError(err.message || 'Impossible de charger les prospects depuis Firestore.');
    } finally {
      setIsLoadingLeads(false);
    }
  }, [isAdmin]);

  // ----------------------------------------------------
  // CATEGORY DATABASE ACTIONS
  // ----------------------------------------------------

  const addCategory = async (categoryData: Partial<Category>): Promise<Category> => {
    const slug = (categoryData.name || '').toLowerCase().normalize('NFD')
      .replace(/[\\u0300-\\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
    const created: Category = {
      id: `cat-${Date.now()}`,
      name: categoryData.name || '',
      slug: slug || `cat-${Date.now()}`,
      icon: categoryData.icon || '📚',
      description: categoryData.description || '',
      is_active: categoryData.is_active !== false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    await saveCategoryToFirestore(created);
    setCategories((prev) => [...prev, created]);
    showToast(`Catégorie "${created.name}" enregistrée dans Firestore.`);
    return created;
  };

  const updateCategory = async (id: string, updates: Partial<Category>): Promise<Category> => {
    const current = categories.find((item) => item.id === id);
    if (!current) throw new Error('Catégorie introuvable.');
    const updated = { ...current, ...updates, updated_at: new Date().toISOString() };
    await saveCategoryToFirestore(updated);
    setCategories((prev) => prev.map((item) => item.id === id ? updated : item));
    showToast('Catégorie mise à jour dans Firestore.');
    return updated;
  };

  const toggleCategoryStatus = async (id: string): Promise<void> => {
    const current = categories.find((item) => item.id === id);
    if (!current) throw new Error('Catégorie introuvable.');
    const updated = { ...current, is_active: !current.is_active, updated_at: new Date().toISOString() };
    await saveCategoryToFirestore(updated);
    setCategories((prev) => prev.map((item) => item.id === id ? updated : item));
    showToast(`Catégorie ${updated.is_active ? 'activée' : 'désactivée'}.`);
  };

  const deleteCategory = async (id: string): Promise<void> => {
    await deleteCategoryFromFirestore(id);
    setCategories((prev) => prev.filter((item) => item.id !== id));
    showToast('Catégorie supprimée de Firestore.');
  };

  const addProduct = async (productData: Partial<Product>): Promise<Product> => {
    const slug = (productData.title || '').toLowerCase().normalize('NFD')
      .replace(/[\\u0300-\\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
    const created: Product = {
      id: `prod-${Date.now()}`,
      title: productData.title || '',
      author: productData.author || '',
      slug: slug || `prod-${Date.now()}`,
      cover: productData.cover || '',
      category: productData.category || '',
      normal_price: productData.normal_price || 0,
      sale_price: productData.sale_price !== undefined ? productData.sale_price : null,
      short_description: productData.short_description || '',
      full_description: productData.full_description || '',
      key_points: productData.key_points || [],
      bonus: productData.bonus || '',
      audio_url: productData.audio_url || '',
      product_url: productData.product_url || `/produits/${slug}`,
      is_best_seller: Boolean(productData.is_best_seller),
      is_active: productData.is_active !== false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    await saveProductToFirestore(created);
    setProducts((prev) => [created, ...prev]);
    showToast(`Livre audio "${created.title}" enregistré dans Firestore.`);
    return created;
  };

  const updateProduct = async (id: string, updates: Partial<Product>): Promise<Product> => {
    const current = products.find((item) => item.id === id);
    if (!current) throw new Error('Livre audio introuvable.');
    const updated = { ...current, ...updates, updated_at: new Date().toISOString() };
    await saveProductToFirestore(updated);
    setProducts((prev) => prev.map((item) => item.id === id ? updated : item));
    showToast('Livre audio mis à jour dans Firestore.');
    return updated;
  };

  const toggleProductActive = async (id: string): Promise<void> => {
    const current = products.find((item) => item.id === id);
    if (!current) throw new Error('Livre audio introuvable.');
    const updated = { ...current, is_active: !current.is_active, updated_at: new Date().toISOString() };
    await saveProductToFirestore(updated);
    setProducts((prev) => prev.map((item) => item.id === id ? updated : item));
    showToast(`Livre audio ${updated.is_active ? 'activé' : 'désactivé'}.`);
  };

  const toggleProductBestSeller = async (id: string): Promise<void> => {
    const current = products.find((item) => item.id === id);
    if (!current) throw new Error('Livre audio introuvable.');
    const updated = { ...current, is_best_seller: !current.is_best_seller, updated_at: new Date().toISOString() };
    await saveProductToFirestore(updated);
    setProducts((prev) => prev.map((item) => item.id === id ? updated : item));
    showToast(`Livre audio ${updated.is_best_seller ? 'marqué Best-Seller' : 'retiré des Best-Sellers'}.`);
  };

  const deleteProduct = async (id: string): Promise<void> => {
    await deleteProductFromFirestore(id);
    setProducts((prev) => prev.filter((item) => item.id !== id));
    showToast('Livre audio supprimé de Firestore.');
  };

  const addTestimonial = async (data: Partial<Testimonial>): Promise<Testimonial> => {
    const created: Testimonial = {
      id: `testi-${Date.now()}`,
      name: data.name || 'Client',
      role: data.role || '',
      company: data.company || '',
      avatar_url: data.avatar_url || data.avatarUrl || '',
      content: data.content || '',
      rating: data.rating || 5,
      audiobook_title: data.audiobook_title || data.audiobookTitle || '',
      is_active: data.is_active === true,
    };
    await saveTestimonialToFirestore(created);
    setTestimonials((prev) => [created, ...prev]);
    showToast('Témoignage enregistré dans Firestore.');
    return created;
  };

  const updateTestimonial = async (id: string, updates: Partial<Testimonial>): Promise<Testimonial> => {
    const current = testimonials.find((item) => item.id === id);
    if (!current) throw new Error('Témoignage introuvable.');
    const updated = { ...current, ...updates };
    await saveTestimonialToFirestore(updated);
    setTestimonials((prev) => prev.map((item) => item.id === id ? updated : item));
    showToast('Témoignage mis à jour dans Firestore.');
    return updated;
  };

  const toggleTestimonialStatus = async (id: string): Promise<void> => {
    const current = testimonials.find((item) => item.id === id);
    if (!current) throw new Error('Témoignage introuvable.');
    const updated = { ...current, is_active: !current.is_active };
    await saveTestimonialToFirestore(updated);
    setTestimonials((prev) => prev.map((item) => item.id === id ? updated : item));
    showToast(`Témoignage ${updated.is_active ? 'publié' : 'dépublié'}.`);
  };

  const deleteTestimonial = async (id: string): Promise<void> => {
    await deleteTestimonialFromFirestore(id);
    setTestimonials((prev) => prev.filter((item) => item.id !== id));
    showToast('Témoignage supprimé de Firestore.');
  };

  const addBlogPost = async (data: Partial<BlogPost>): Promise<BlogPost> => {
    const slug = (data.slug || data.title || `article-${Date.now()}`).toLowerCase()
      .normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
    const created: BlogPost = {
      id: `blog-${Date.now()}`,
      title: data.title || '',
      slug: slug || `blog-${Date.now()}`,
      excerpt: data.excerpt || '',
      content: data.content || '',
      category: data.category || 'Méthodologie & Efficacité',
      author: data.author || 'Équipe Éditoriale VISION BOOKS',
      date: data.date || new Date().toLocaleDateString('fr-FR'),
      readTime: data.readTime || '5 min',
      imageUrl: data.imageUrl || data.image_url || '',
      is_published: data.is_published !== false,
    };
    await saveBlogPostToFirestore(created);
    setBlogPosts((prev) => [created, ...prev]);
    showToast('Article enregistré dans Firestore.');
    return created;
  };

  const updateBlogPost = async (id: string, updates: Partial<BlogPost>): Promise<BlogPost> => {
    const current = blogPosts.find((item) => item.id === id);
    if (!current) throw new Error('Article introuvable.');
    const updated = { ...current, ...updates };
    await saveBlogPostToFirestore(updated);
    setBlogPosts((prev) => prev.map((item) => item.id === id ? updated : item));
    showToast('Article mis à jour dans Firestore.');
    return updated;
  };

  const toggleBlogPostStatus = async (id: string): Promise<void> => {
    const current = blogPosts.find((item) => item.id === id);
    if (!current) throw new Error('Article introuvable.');
    const updated = { ...current, is_published: !current.is_published };
    await saveBlogPostToFirestore(updated);
    setBlogPosts((prev) => prev.map((item) => item.id === id ? updated : item));
    showToast(`Article ${updated.is_published ? 'publié' : 'dépublié'}.`);
  };

  const deleteBlogPost = async (id: string): Promise<void> => {
    await deleteBlogPostFromFirestore(id);
    setBlogPosts((prev) => prev.filter((item) => item.id !== id));
    showToast('Article supprimé de Firestore.');
  };

  const updateLeadStatus = async (id: string, status: Lead['status']): Promise<void> => {
    setLeads((prev) =>
      prev.map((l) => (l.id === id ? { ...l, status } : l))
    );
    try {
      await updateLeadInFirestore(id, { status });
      showToast('Statut du prospect mis à jour dans Firestore.', 'success');
    } catch (e) {
      console.warn('Could not update status in Firestore:', e);
    }
  };

  const updateLeadData = async (id: string, updates: Partial<Lead>): Promise<void> => {
    // 1. Optimistic local update
    setLeads((prev) =>
      prev.map((l) => (l.id === id ? { ...l, ...updates } : l))
    );

    // 2. Persist in Firestore with write confirmation
    try {
      await updateLeadInFirestore(id, updates);
    } catch (e: any) {
      console.error('[Firestore] Échec de mise à jour du prospect:', e);
      showToast('Erreur lors de la sauvegarde du prospect dans Firestore.', 'error');
      throw e;
    }

  };

  const addLead = async (leadData: any): Promise<{ success: boolean; download_url?: string; lead?: Lead }> => {
    const firstName = String(leadData.first_name || leadData.name || '').trim();
    const whatsapp = String(leadData.whatsapp || leadData.phone || '').trim();
    const leadMagnetId = leadData.lead_magnet_id || null;
    const source = leadData.source || 'Page de capture';

    if (!firstName) {
      const err = new Error('Le prénom est obligatoire pour enregistrer le prospect.');
      showToast(err.message, 'error');
      throw err;
    }

    const digits = whatsapp.replace(/[^0-9]/g, '');
    if (digits.length < 8) {
      const err = new Error('Veuillez renseigner un numéro WhatsApp valide avec indicatif pays (au moins 8 chiffres).');
      showToast(err.message, 'error');
      throw err;
    }

    // Accidental duplicate prevention:
    // If the exact same contact already requested the exact same lead magnet, avoid duplicate creation while still providing download
    const existingDup = leads.find((l) => {
      const lDigits = (l.whatsapp || l.phone || '').replace(/[^0-9]/g, '');
      const lName = (l.first_name || l.name || '').trim().toLowerCase();
      return (
        lDigits === digits &&
        lName === firstName.toLowerCase() &&
        l.lead_magnet_id === leadMagnetId
      );
    });

    const lm = leadMagnets.find((m) => m.id === leadMagnetId);
    const downloadUrl = lm?.file_url || lm?.download_url || undefined;
    const leadMagnetTitle = lm?.title || leadData.lead_magnet_title || 'Guide offert';

    if (existingDup) {
      showToast('Votre accès a déjà été validé ! Téléchargement prêt.', 'info');
      return { success: true, download_url: downloadUrl, lead: existingDup };
    }

    // 1. Stable, collision-free Firestore ID
    const stableId = leadData.id || `lead-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
    const now = new Date();
    const formattedDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const leadPayload: Partial<Lead> = {
      id: stableId,
      first_name: firstName,
      whatsapp,
      lead_magnet_id: leadMagnetId,
      lead_magnet_title: leadMagnetTitle,
      source,
      created_at: formattedDate,
      date: formattedDate.split(' ')[0],
      time: formattedDate.split(' ')[1] || '00:00',
      status: 'nouveau',
      name: firstName,
      phone: whatsapp,
      createdAt: formattedDate,
      followup_j1: leadData.followup_j1 || '',
      followup_j2: leadData.followup_j2 || '',
      followup_j3: leadData.followup_j3 || '',
      followup_generated_at: leadData.followup_generated_at || '',
      followup_updated_at: leadData.followup_updated_at || '',
      followup_status_j1: leadData.followup_status_j1 || 'a_envoyer',
      followup_status_j2: leadData.followup_status_j2 || 'a_envoyer',
      followup_status_j3: leadData.followup_status_j3 || 'a_envoyer',
    };

    // 2. Enregistrer d'abord dans Supabase via une API serveur protégée.
    // La clé service_role ne quitte jamais le serveur Vercel.
    let supabaseSaved = false;
    if (import.meta.env.VITE_SUPABASE_CATALOG_ENABLED === 'true') {
      try {
        await api.createLead({
          id: stableId,
          first_name: firstName,
          whatsapp,
          lead_magnet_id: leadMagnetId,
          lead_magnet_title: leadMagnetTitle,
          source,
        });
        supabaseSaved = true;
      } catch (supabaseErr: any) {
        console.error('[Supabase] Échec critique de capture du prospect:', supabaseErr);
        throw new Error(supabaseErr.message || 'Impossible d’enregistrer votre inscription. Veuillez réessayer.');
      }
    }

    // 3. Conserver Firebase en double écriture pendant la migration.
    let savedLead: Lead;
    try {
      savedLead = await createLeadInFirestore(leadPayload);
    } catch (firestoreErr: any) {
      console.error('[Firestore] Échec d\'enregistrement du prospect:', firestoreErr);
      if (!supabaseSaved) {
        const userMsg = 'Impossible d\'enregistrer le prospect. Vérifiez votre connexion et réessayez.';
        showToast(userMsg, 'error');
        throw new Error(userMsg);
      }
      // Supabase est la source de capture validée; conserver l'accès au téléchargement
      // même si l'ancienne sauvegarde Firebase échoue pendant la migration.
      savedLead = leadPayload as Lead;
      showToast('Prospect enregistré dans Supabase. Synchronisation Firebase à vérifier.', 'info');
    }


    // 4. Mise à jour de l'état local
    setLeads((prev) => [savedLead, ...prev.filter((l) => l.id !== savedLead.id)]);
    showToast('Prospect enregistré avec succès dans Firestore !', 'success');

    return { success: true, download_url: downloadUrl, lead: savedLead };
  };

  const deleteLead = async (id: string): Promise<void> => {
    // 1. Optimistic removal
    setLeads((prev) => prev.filter((l) => l.id !== id));

    // 2. Suppression dans Firestore
    try {
      await deleteLeadFromFirestore(id);
    } catch (e: any) {
      console.error('Could not delete lead from Firestore:', e);
      showToast('Erreur lors de la suppression du prospect dans Firestore.', 'error');
      await refreshLeads().catch(() => {});
      throw e;
    }

    showToast('Prospect supprimé de la base de données.', 'info');
  };

  const toggleLeadMagnetStatus = async (id: string): Promise<void> => {
    const current = leadMagnets.find((item) => item.id === id);
    if (!current) throw new Error('Ressource introuvable.');
    const updated = { ...current, active: !current.active, status: current.active ? 'brouillon' : 'actif' };
    await saveLeadMagnetToFirestore(updated);
    setLeadMagnets((prev) => prev.map((item) => item.id === id ? updated : item));
    showToast('Statut de la ressource mis à jour dans Firestore.');
  };

  const addLeadMagnet = async (lmData: any): Promise<LeadMagnet> => {
    const slug = (lmData.slug || lmData.title || `ressource-${Date.now()}`).toLowerCase()
      .normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
    const created: LeadMagnet = {
      id: `lm-${Date.now()}`,
      title: lmData.title || '',
      slug: slug || `lm-${Date.now()}`,
      image: lmData.image || '',
      description: lmData.description || '',
      benefits: lmData.benefits || [],
      file_url: lmData.file_url || '',
      active: lmData.active !== false,
      created_at: new Date().toISOString(),
      downloads_count: 0,
      downloadsCount: 0,
      status: lmData.active === false ? 'brouillon' : 'actif',
    };
    await saveLeadMagnetToFirestore(created);
    setLeadMagnets((prev) => [created, ...prev]);
    showToast(`Ressource "${created.title}" enregistrée dans Firestore.`);
    return created;
  };

  const updateLeadMagnet = async (id: string, updates: Partial<LeadMagnet>): Promise<LeadMagnet> => {
    const current = leadMagnets.find((item) => item.id === id);
    if (!current) throw new Error('Ressource introuvable.');
    const updated = { ...current, ...updates };
    await saveLeadMagnetToFirestore(updated);
    setLeadMagnets((prev) => prev.map((item) => item.id === id ? updated : item));
    showToast('Ressource mise à jour dans Firestore.');
    return updated;
  };

  const deleteLeadMagnet = async (id: string): Promise<void> => {
    await deleteLeadMagnetFromFirestore(id);
    setLeadMagnets((prev) => prev.filter((item) => item.id !== id));
    showToast('Ressource supprimée de Firestore.');
  };

  const updateSettings = async (newSettings: Record<string, string>): Promise<Record<string, string>> => {
    await Promise.all(Object.entries(newSettings).map(([key, value]) => saveSettingToFirestore(key, value)));
    setSettings((prev) => ({ ...prev, ...newSettings }));
    showToast('Paramètres enregistrés dans Firestore.');
    return newSettings;
  };

  const updateVipPack = async (data: Partial<VipPack>): Promise<VipPack> => {
    const updated = { ...(vipPack || { id: 'default' }), ...data, id: 'default' } as VipPack;
    await saveVipPackToFirestore(updated);
    setVipPack(updated);
    showToast('Pack VIP enregistré dans Firestore.', 'success');
    return updated;
  };

  const toggleVipPackActive = async (): Promise<VipPack | null> => {
    if (!vipPack) return null;
    const updated = { ...vipPack, is_active: !vipPack.is_active };
    await saveVipPackToFirestore(updated);
    setVipPack(updated);
    showToast(`Pack VIP ${updated.is_active ? 'activé' : 'désactivé'}.`, 'info');
    return updated;
  };

  const deleteVipPack = async (): Promise<void> => {
    await deleteVipPackFromFirestore();
    setVipPack(null);
    showToast('Pack VIP supprimé de Firestore.', 'info');
  };

  return (
    <AppContext.Provider
      value={{
        currentPath,
        navigateTo,
        activeAdminTab,
        setActiveAdminTab,
        isLoading,
        refreshData,
        toasts,
        showToast,
        removeToast,
        categories,
        addCategory,
        updateCategory,
        toggleCategoryStatus,
        deleteCategory,
        products,
        addProduct,
        updateProduct,
        toggleProductActive,
        toggleProductBestSeller,
        deleteProduct,
        testimonials,
        addTestimonial,
        updateTestimonial,
        toggleTestimonialStatus,
        deleteTestimonial,
        blogPosts,
        addBlogPost,
        updateBlogPost,
        toggleBlogPostStatus,
        deleteBlogPost,
        leads,
        isLoadingLeads,
        leadsError,
        refreshLeads,
        updateLeadStatus,
        updateLeadData,
        addLead,
        deleteLead,
        leadMagnets,
        toggleLeadMagnetStatus,
        addLeadMagnet,
        updateLeadMagnet,
        deleteLeadMagnet,
        vipPack,
        updateVipPack,
        toggleVipPackActive,
        deleteVipPack,
        settings,
        updateSettings,
        activePreviewProduct,
        setActivePreviewProduct,
        selectedCategoryFilter,
        setSelectedCategoryFilter,
      }}
    >
      {children}

      {/* Global Toast Container */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 pointer-events-none max-w-sm w-full">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center justify-between rounded-lg border p-3.5 shadow-xl text-xs backdrop-blur-md transition-all ${
              toast.type === 'error'
                ? 'border-red-800 bg-red-950/90 text-red-200'
                : toast.type === 'info'
                ? 'border-blue-800 bg-neutral-900/95 text-blue-200'
                : 'border-amber-500/50 bg-neutral-950/95 text-neutral-100'
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-amber-400" />
              <span>{toast.message}</span>
            </div>
            <button
              onClick={() => removeToast(toast.id)}
              className="ml-3 text-neutral-400 hover:text-white"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
