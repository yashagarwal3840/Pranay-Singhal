import React, { useState, useEffect } from "react";
import { PantryItem, ShoppingItem, UserProfile } from "./types";
import HomeTab from "./components/HomeTab";
import PantryTab from "./components/PantryTab";
import ShoppingTab from "./components/ShoppingTab";
import SettingsTab from "./components/SettingsTab";
import BudgetTab from "./components/BudgetTab";
import AuthErrorModal from "./components/AuthErrorModal";
import { House, FolderHeart, ChefHat, ShoppingCart, Activity, User, PlusCircle, Search, Camera, AlertTriangle, X } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { onAuthStateChanged, User as FirebaseUser } from "firebase/auth";
import { useRef } from "react";
import { 
  collection, 
  onSnapshot, 
  doc, 
  setDoc, 
  deleteDoc, 
  updateDoc, 
  writeBatch, 
  getDocs 
} from "firebase/firestore";
import { auth, db, signInWithGoogle, logOut, handleFirestoreError, OperationType } from "./firebase";

const INITIAL_PROFILE: UserProfile = {
  name: "Alex",
  pantryHealth: 78,
  avatarUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuDn6Z12ytTFYgYR2C04ckXKVpMnbknjKQwn2C8diFuZS7DmIcacQlYj6Vkzv9wfYs5M0w9kGTBPKj2UH--QEve1iFweBx_DGFNnFutq7po87tUzsO8H2oCXTsV2UDc5_LHGnQSMFfjihF0_7R_d5ggbpArk5AR3rxV6iQC4P6UVUb4K70xE_MSaCGBgr7Dx_2WulyT-MjFK5X5-xCwGn19Y6NbzeYy2xUMNlSTHAnxmrTkVzgNHJozk17YBbIm1I7tLmo-hd5qPt4tj"
};

// Compute dynamic date helpers to keep lists realistic from actual current time May 25, 2026
const getRelativeDateISO = (daysOffset: number) => {
  const d = new Date("2026-05-25T16:59:41Z");
  d.setDate(d.getDate() + daysOffset);
  return d.toISOString();
};

const INITIAL_PANTRY: PantryItem[] = [
  {
    id: "p1",
    name: "Whole Milk",
    category: "Dairy & Eggs",
    quantity: 1,
    unit: "bottle",
    addedDate: getRelativeDateISO(-3),
    expiryDate: getRelativeDateISO(1), // Tomorrow!
    status: "expiring",
    percentageLeft: 40
  },
  {
    id: "p2",
    name: "Spinach",
    category: "Vegetables & Fruits",
    quantity: 1,
    unit: "bag",
    addedDate: getRelativeDateISO(-1),
    expiryDate: getRelativeDateISO(3), // 3 days remaining
    status: "expiring",
    percentageLeft: 70
  },
  {
    id: "p3",
    name: "Greek Yogurt",
    category: "Dairy & Eggs",
    quantity: 1,
    unit: "container",
    addedDate: getRelativeDateISO(-2),
    expiryDate: getRelativeDateISO(4), // 4 days remaining
    status: "expiring",
    percentageLeft: 60
  },
  {
    id: "p4",
    name: "Cream",
    category: "Dairy & Eggs",
    quantity: 1,
    unit: "bottle",
    addedDate: getRelativeDateISO(-2),
    expiryDate: getRelativeDateISO(6),
    status: "fresh",
    percentageLeft: 100
  },
  {
    id: "p5",
    name: "Mushrooms",
    category: "Vegetables & Fruits",
    quantity: 1,
    unit: "pack",
    addedDate: getRelativeDateISO(-1),
    expiryDate: getRelativeDateISO(5),
    status: "fresh",
    percentageLeft: 100
  },
  {
    id: "p6",
    name: "Pasta",
    category: "Pantry & Grains",
    quantity: 1,
    unit: "pack",
    addedDate: getRelativeDateISO(-10),
    expiryDate: getRelativeDateISO(20),
    status: "fresh",
    percentageLeft: 100
  },
  {
    id: "p7",
    name: "Garlic",
    category: "Pantry & Grains",
    quantity: 1,
    unit: "clove",
    addedDate: getRelativeDateISO(-5),
    expiryDate: getRelativeDateISO(15),
    status: "fresh",
    percentageLeft: 80
  },
  {
    id: "p8",
    name: "Avocado",
    category: "Vegetables & Fruits",
    quantity: 2,
    unit: "pcs",
    addedDate: getRelativeDateISO(-2),
    expiryDate: getRelativeDateISO(4),
    status: "expiring",
    percentageLeft: 100
  }
];



const INITIAL_SHOPPING: ShoppingItem[] = [
  { id: "s1", name: "Parmesan Cheese", checked: false, quantity: "30g", category: "Dairy & Eggs", fromPantryDepletion: false, price: 5.50 },
  { id: "s2", name: "Cherry Tomatoes", checked: false, quantity: "1 pack", category: "Vegetables & Fruits", fromPantryDepletion: false, price: 3.20 }
];

export default function App() {
  const [activeTab, setActiveTab] = useState<number>(0);
  const [expiredAlertItems, setExpiredAlertItems] = useState<string[]>([]);

  // Basic Settings Configurations State
  const [expiringThreshold, setExpiringThreshold] = useState<number>(() => {
    return Number(localStorage.getItem("smartpantry_expiring_threshold") || "4");
  });
  const [ecoUnit, setEcoUnit] = useState<"kg" | "lbs">(
    (localStorage.getItem("smartpantry_eco_unit") as "kg" | "lbs") || "kg"
  );
  const [audioNotifications, setAudioNotifications] = useState<boolean>(() => {
    return localStorage.getItem("smartpantry_audio_notifications") !== "false";
  });

  // Real-time Expiration Toasts State
  const [activeToasts, setActiveToasts] = useState<{ id: string; name: string; itemId: string; timestamp: number }[]>([]);
  const [isFirstLoadOfPantry, setIsFirstLoadOfPantry] = useState(true);
  const previouslyExpiredIdsRef = useRef<Set<string>>(new Set());
  
  // Firebase Auth and loading states
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [syncingMigration, setSyncingMigration] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    try {
      setAuthError(null);
      await signInWithGoogle();
    } catch (err: any) {
      console.warn("Google sign-in encountered an error:", err);
      const errMsg = err?.message || String(err);
      if (errMsg.includes("popup-closed-by-user") || errMsg.includes("cancelled-popup-request") || errMsg.includes("popup-blocked")) {
        setAuthError("iframe-blocked");
      } else {
        setAuthError(errMsg);
      }
    }
  };

  // Core database states fallback local before authenticated
  const [pantryItems, setPantryItems] = useState<PantryItem[]>(() => {
    const saved = localStorage.getItem("smartpantry_items_v2");
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { console.error(e); }
    }
    return INITIAL_PANTRY;
  });

  const [shoppingItems, setShoppingItems] = useState<ShoppingItem[]>(() => {
    const saved = localStorage.getItem("smartpantry_shopping_v2");
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { console.error(e); }
    }
    return INITIAL_SHOPPING;
  });

  const [totalWastePrevented, setTotalWastePrevented] = useState<number>(() => {
    const saved = localStorage.getItem("smartpantry_waste_prevented_v2");
    return saved ? Number(saved) : 2.4;
  });

  const [budgetLimit, setBudgetLimit] = useState<number>(() => {
    const saved = localStorage.getItem("smartpantry_shopping_budget");
    return saved ? parseFloat(saved) : 500.00;
  });

  const handleUpdateBudgetLimit = (limit: number) => {
    setBudgetLimit(limit);
    localStorage.setItem("smartpantry_shopping_budget", limit.toString());
  };

  // Track Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setLoadingAuth(false);
    });
    return unsubscribe;
  }, []);

  // Listen to Firestore if authenticated, otherwise use local fallback
  useEffect(() => {
    if (!currentUser) {
      const savedPantry = localStorage.getItem("smartpantry_items_v2");
      if (savedPantry) {
        try { setPantryItems(JSON.parse(savedPantry)); } catch (e) { console.error(e); }
      } else {
        setPantryItems(INITIAL_PANTRY);
      }
      
      const savedShopping = localStorage.getItem("smartpantry_shopping_v2");
      if (savedShopping) {
        try { setShoppingItems(JSON.parse(savedShopping)); } catch (e) { console.error(e); }
      } else {
        setShoppingItems(INITIAL_SHOPPING);
      }

      const savedWaste = localStorage.getItem("smartpantry_waste_prevented_v2");
      setTotalWastePrevented(savedWaste ? Number(savedWaste) : 2.4);
      return;
    }

    // Auth is true: listen to user metadata
    const userDocRef = doc(db, "users", currentUser.uid);
    const unsubUser = onSnapshot(userDocRef, (userSnap) => {
      if (userSnap.exists()) {
        const udata = userSnap.data();
        if (udata.totalWastePrevented !== undefined) {
          setTotalWastePrevented(udata.totalWastePrevented);
        }
      } else {
        // Initialize user document in firestore
        const initialUserData = {
          uid: currentUser.uid,
          name: currentUser.displayName || "Alex",
          avatarUrl: currentUser.photoURL || INITIAL_PROFILE.avatarUrl,
          totalWastePrevented: 0,
          email: currentUser.email || ""
        };
        setDoc(userDocRef, initialUserData).catch(err => {
          handleFirestoreError(err, OperationType.WRITE, `users/${currentUser.uid}`);
        });
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${currentUser.uid}`);
    });

    // Listen to Pantry Subcollection
    const pantryColRef = collection(db, "users", currentUser.uid, "pantry");
    const unsubPantry = onSnapshot(pantryColRef, (snapshot) => {
      const items: PantryItem[] = [];
      snapshot.forEach((d) => {
        items.push(d.data() as PantryItem);
      });
      items.sort((a, b) => new Date(b.addedDate).getTime() - new Date(a.addedDate).getTime());
      setPantryItems(items);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${currentUser.uid}/pantry`);
    });

    // Listen to Shopping Subcollection
    const shoppingColRef = collection(db, "users", currentUser.uid, "shopping");
    const unsubShopping = onSnapshot(shoppingColRef, (snapshot) => {
      const items: ShoppingItem[] = [];
      snapshot.forEach((d) => {
        items.push(d.data() as ShoppingItem);
      });
      setShoppingItems(items);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${currentUser.uid}/shopping`);
    });

    return () => {
      unsubUser();
      unsubPantry();
      unsubShopping();
    };
  }, [currentUser]);

  // Handle client-to-cloud data migration on first login!
  useEffect(() => {
    if (!currentUser) return;

    const runMigration = async () => {
      try {
        setSyncingMigration(true);
        const colRef = collection(db, "users", currentUser.uid, "pantry");
        const cloudSnap = await getDocs(colRef);
        
        if (cloudSnap.empty) {
          const batch = writeBatch(db);
          
          const userDocRef = doc(db, "users", currentUser.uid);
          batch.set(userDocRef, {
            uid: currentUser.uid,
            name: currentUser.displayName || "Alex",
            avatarUrl: currentUser.photoURL || INITIAL_PROFILE.avatarUrl,
            totalWastePrevented: 0, // Starts at 0 for fresh cloud account
            email: currentUser.email || ""
          });

          // Do not write default pantry or shopping items into the subcollections.
          // This keeps the first-time user's pantry clean and empty, allowing them to manually add or select items.

          await batch.commit();
        }
      } catch (err) {
        console.error("Autosync cloud DB migration error: ", err);
      } finally {
        setSyncingMigration(false);
      }
    };

    runMigration();
  }, [currentUser]);

  // Local notification check upon app load for expired items
  useEffect(() => {
    const now = new Date().getTime();
    const expiredList = pantryItems
      .filter((item) => new Date(item.expiryDate).getTime() <= now)
      .map((item) => item.name);

    if (expiredList.length > 0) {
      setExpiredAlertItems(expiredList);
    }
  }, []);

  // Save changes to local storage when not logged in
  useEffect(() => {
    if (!currentUser) {
      localStorage.setItem("smartpantry_items_v2", JSON.stringify(pantryItems));
    }
  }, [pantryItems, currentUser]);

  useEffect(() => {
    if (!currentUser) {
      localStorage.setItem("smartpantry_shopping_v2", JSON.stringify(shoppingItems));
    }
  }, [shoppingItems, currentUser]);

  useEffect(() => {
    if (!currentUser) {
      localStorage.setItem("smartpantry_waste_prevented_v2", totalWastePrevented.toString());
    }
  }, [totalWastePrevented, currentUser]);

  // Keep settings values safely stored in browser cache
  useEffect(() => {
    localStorage.setItem("smartpantry_expiring_threshold", expiringThreshold.toString());
  }, [expiringThreshold]);

  useEffect(() => {
    localStorage.setItem("smartpantry_eco_unit", ecoUnit);
  }, [ecoUnit]);

  useEffect(() => {
    localStorage.setItem("smartpantry_audio_notifications", audioNotifications.toString());
  }, [audioNotifications]);

  // Synthesize soft clean audio alert on status transitions
  const playExpiredSound = () => {
    if (!audioNotifications) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = "sine";
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); 
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15); 
      
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.45);
    } catch (e) {
      console.warn("Chime playback hit permission constraint: ", e);
    }
  };

  // Dispatch a subtle non-blocking notification toast alert
  const addSubtleNotification = (item: PantryItem) => {
    const toastId = `${Date.now()}_${item.id}`;
    setActiveToasts((prev) => [
      ...prev,
      { id: toastId, name: item.name, itemId: item.id, timestamp: Date.now() }
    ]);
    playExpiredSound();

    // Auto dismiss toast after 6 seconds
    setTimeout(() => {
      setActiveToasts((prev) => prev.filter((t) => t.id !== toastId));
    }, 6000);
  };

  // Build the initial expired tracking records
  useEffect(() => {
    if (pantryItems.length > 0 && isFirstLoadOfPantry) {
      const initialExpired = new Set<string>();
      pantryItems.forEach((i) => {
        if (i.status === "expired") {
          initialExpired.add(i.id);
        }
      });
      previouslyExpiredIdsRef.current = initialExpired;
      setIsFirstLoadOfPantry(false);
    } else if (pantryItems.length === 0 && isFirstLoadOfPantry) {
      setIsFirstLoadOfPantry(false);
    }
  }, [pantryItems, isFirstLoadOfPantry]);

  // Watch for food items that transition to expired while user works actively in app
  useEffect(() => {
    if (isFirstLoadOfPantry) return;

    pantryItems.forEach((item) => {
      const wasExpired = previouslyExpiredIdsRef.current.has(item.id);
      const isCurrentlyExpired = item.status === "expired";

      if (!wasExpired && isCurrentlyExpired) {
        addSubtleNotification(item);
        previouslyExpiredIdsRef.current.add(item.id);
      } else if (wasExpired && !isCurrentlyExpired) {
        previouslyExpiredIdsRef.current.delete(item.id);
      }
    });
  }, [pantryItems, isFirstLoadOfPantry]);

  // Background ticker re-checking thresholds and logging adjustments (runs every 5 seconds)
  useEffect(() => {
    const interval = setInterval(async () => {
      const now = new Date().getTime();

      if (currentUser) {
        for (const item of pantryItems) {
          const hoursLeft = (new Date(item.expiryDate).getTime() - now) / (1000 * 60 * 60);
          let expectedStatus: typeof item.status = "fresh";
          if (hoursLeft <= 0) {
            expectedStatus = "expired";
          } else if (hoursLeft <= expiringThreshold * 24) {
            expectedStatus = "expiring";
          }

          if (expectedStatus !== item.status) {
            const docRef = doc(db, "users", currentUser.uid, "pantry", item.id);
            try {
              await updateDoc(docRef, { status: expectedStatus });
            } catch (err) {
              console.error("Autoyield cloud status change error: ", err);
            }
          }
        }
      } else {
        setPantryItems((prevItems) => {
          let hasChange = false;
          const updated = prevItems.map((item) => {
            const hoursLeft = (new Date(item.expiryDate).getTime() - now) / (1000 * 60 * 60);
            let expectedStatus: typeof item.status = "fresh";
            if (hoursLeft <= 0) {
              expectedStatus = "expired";
            } else if (hoursLeft <= expiringThreshold * 24) {
              expectedStatus = "expiring";
            }

            if (expectedStatus !== item.status) {
              hasChange = true;
              return { ...item, status: expectedStatus };
            }
            return item;
          });
          return hasChange ? updated : prevItems;
        });
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [pantryItems, currentUser, expiringThreshold]);

  // Handler to force local or remote timer expiration in test sandbox
  const handleTriggerTestExpiration = async (itemId: string, secondsFromNow: number) => {
    const targetItem = pantryItems.find((p) => p.id === itemId);
    if (!targetItem) return;

    const futureDate = new Date(Date.now() + secondsFromNow * 1000).toISOString();

    if (currentUser) {
      try {
        const docRef = doc(db, "users", currentUser.uid, "pantry", itemId);
        await updateDoc(docRef, {
          expiryDate: futureDate,
          status: "fresh" // reset to fresh to let background check trigger transition live
        });
      } catch (err) {
        console.error("Test simulator cloud database rewrite failed: ", err);
      }
    } else {
      setPantryItems((prev) =>
        prev.map((i) =>
          i.id === itemId ? { ...i, expiryDate: futureDate, status: "fresh" } : i
        )
      );
    }
  };

  // Reset local development database handler
  const handleResetData = async () => {
    if (currentUser) {
      try {
        const batch = writeBatch(db);
        const pantrySnap = await getDocs(collection(db, "users", currentUser.uid, "pantry"));
        pantrySnap.forEach((doc) => {
          batch.delete(doc.ref);
        });

        const shoppingSnap = await getDocs(collection(db, "users", currentUser.uid, "shopping"));
        shoppingSnap.forEach((doc) => {
          batch.delete(doc.ref);
        });

        const userDocRef = doc(db, "users", currentUser.uid);
        batch.set(userDocRef, {
          uid: currentUser.uid,
          name: currentUser.displayName || "Alex",
          avatarUrl: currentUser.photoURL || INITIAL_PROFILE.avatarUrl,
          totalWastePrevented: 0,
          email: currentUser.email || ""
        });

        await batch.commit();
      } catch (err) {
        console.error("Failed to reset Cloud Firestore database: ", err);
      }
    } else {
      localStorage.removeItem("smartpantry_items_v2");
      localStorage.removeItem("smartpantry_shopping_v2");
      localStorage.removeItem("smartpantry_waste_prevented_v2");
      setPantryItems([]);
      setShoppingItems([]);
      setTotalWastePrevented(2.4);
    }
    setExpiringThreshold(4);
    setEcoUnit("kg");
  };

  // Calculations for Expiration indicators and Stock rules (offline audit fallback)
  useEffect(() => {
    if (currentUser) return; // Managed live in cloud/db callbacks
    setPantryItems((prevItems) => {
      let changed = false;
      const updated = prevItems.map((item) => {
        const hoursLeft = (new Date(item.expiryDate).getTime() - new Date().getTime()) / (1000 * 60 * 60);
        let newStatus: typeof item.status = "fresh";
        if (hoursLeft <= 0) {
          newStatus = "expired";
        } else if (hoursLeft <= expiringThreshold * 24) {
          newStatus = "expiring";
        }

        if (newStatus !== item.status) {
          changed = true;
          return { ...item, status: newStatus };
        }
        return item;
      });
      return changed ? updated : prevItems;
    });
  }, [currentUser, expiringThreshold]);

  // Update percentages left of food
  const handleUpdatePercent = async (id: string, percent: number) => {
    const item = pantryItems.find((p) => p.id === id);
    if (!item) return;

    let updatedPrev = item.percentageLeft;
    let delta = Math.max(0, (updatedPrev - percent) / 100);
    let newWastePrevented = totalWastePrevented;
    if (delta > 0) {
      newWastePrevented = totalWastePrevented + (delta * item.quantity * 0.4);
      setTotalWastePrevented(newWastePrevented);
    }

    if (currentUser) {
      const docPath = `users/${currentUser.uid}/pantry/${id}`;
      try {
        const batch = writeBatch(db);
        batch.update(doc(db, "users", currentUser.uid, "pantry", id), { percentageLeft: percent });
        batch.update(doc(db, "users", currentUser.uid), { totalWastePrevented: newWastePrevented });
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, docPath);
      }
    } else {
      setPantryItems((prev) =>
        prev.map((i) => (i.id === id ? { ...i, percentageLeft: percent } : i))
      );
    }
  };

  // Add Item to Pantry dynamically
  const handleAddItem = async (item: Omit<PantryItem, "id" | "status">) => {
    const id = Date.now().toString();
    const hoursLeft = (new Date(item.expiryDate).getTime() - new Date().getTime()) / (1000 * 60 * 60);
    const status = hoursLeft <= 0 ? "expired" : hoursLeft <= expiringThreshold * 24 ? "expiring" : "fresh";

    const newItem: PantryItem = {
      ...item,
      id,
      status: status as PantryItem["status"]
    };

    if (currentUser) {
      const docPath = `users/${currentUser.uid}/pantry/${id}`;
      try {
        await setDoc(doc(db, "users", currentUser.uid, "pantry", id), newItem);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, docPath);
      }
    } else {
      setPantryItems((prev) => [newItem, ...prev]);
    }
  };

  // Bulk add scanned items
  const handleBulkAdd = async (scanItems: { name: string; category: string; quantity: number; unit: string; expiryDays: number }[]) => {
    const freshItems = scanItems.map((s, idx) => {
      const expiry = new Date();
      expiry.setDate(expiry.getDate() + s.expiryDays);
      return {
        id: `scan_${Date.now()}_${idx}`,
        name: s.name,
        category: s.category,
        quantity: s.quantity,
        unit: s.unit || "pcs",
        addedDate: new Date().toISOString(),
        expiryDate: expiry.toISOString(),
        percentageLeft: 100,
        status: "fresh" as const
      };
    });

    if (currentUser) {
      try {
        const batch = writeBatch(db);
        freshItems.forEach((item) => {
          const docRef = doc(db, "users", currentUser.uid!, "pantry", item.id);
          batch.set(docRef, item);
        });
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${currentUser.uid}/pantry`);
      }
    } else {
      setPantryItems((prev) => [...freshItems, ...prev]);
    }
  };

  // Delete pantry item
  const handleDeleteItem = async (id: string) => {
    if (currentUser) {
      const docPath = `users/${currentUser.uid}/pantry/${id}`;
      try {
        await deleteDoc(doc(db, "users", currentUser.uid, "pantry", id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, docPath);
      }
    } else {
      setPantryItems((prev) => prev.filter((i) => i.id !== id));
    }
  };

  // Shopping List Actions
  const handleToggleShoppingCheck = async (id: string) => {
    const item = shoppingItems.find((i) => i.id === id);
    if (!item) return;

    if (currentUser) {
      const docPath = `users/${currentUser.uid}/shopping/${id}`;
      try {
        await updateDoc(doc(db, "users", currentUser.uid, "shopping", id), { checked: !item.checked });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, docPath);
      }
    } else {
      setShoppingItems((prev) =>
        prev.map((i) => (i.id === id ? { ...i, checked: !i.checked } : i))
      );
    }
  };

  const handleAddShoppingItem = async (name: string, quantity: string, category: string, price?: number) => {
    const id = Date.now().toString();
    const newItem: ShoppingItem = { 
      id, 
      name, 
      checked: false, 
      quantity, 
      category, 
      fromPantryDepletion: false, 
      price: price || 0 
    };

    if (currentUser) {
      const docPath = `users/${currentUser.uid}/shopping/${id}`;
      try {
        await setDoc(doc(db, "users", currentUser.uid, "shopping", id), newItem);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, docPath);
      }
    } else {
      setShoppingItems((prev) => [newItem, ...prev]);
    }
  };

  const handleUpdateShoppingItemPrice = async (id: string, price: number) => {
    if (currentUser) {
      const docPath = `users/${currentUser.uid}/shopping/${id}`;
      try {
        await updateDoc(doc(db, "users", currentUser.uid, "shopping", id), { price });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, docPath);
      }
    } else {
      setShoppingItems((prev) =>
        prev.map((i) => (i.id === id ? { ...i, price } : i))
      );
    }
  };

  const handleDeleteShoppingItem = async (id: string) => {
    if (currentUser) {
      const docPath = `users/${currentUser.uid}/shopping/${id}`;
      try {
        await deleteDoc(doc(db, "users", currentUser.uid, "shopping", id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, docPath);
      }
    } else {
      setShoppingItems((prev) => prev.filter((i) => i.id !== id));
    }
  };

  const handleClearCheckedShopping = async () => {
    const checkedItems = shoppingItems.filter((i) => i.checked);
    if (checkedItems.length === 0) return;

    if (currentUser) {
      try {
        const batch = writeBatch(db);
        checkedItems.forEach((item) => {
          const docRef = doc(db, "users", currentUser.uid!, "shopping", item.id);
          batch.delete(docRef);
        });
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${currentUser.uid}/shopping`);
      }
    } else {
      setShoppingItems((prev) => prev.filter((i) => !i.checked));
    }
  };

  // Automatically replenish pantry items with quantity left <= 20%
  const handleAutoReplenish = async () => {
    const lowStockPantry = pantryItems.filter((i) => i.percentageLeft <= 20);
    if (lowStockPantry.length === 0) {
      alert("No urgent low-stock items detected in your pantry! Great job!");
      return;
    }

    const newShoppingItems: ShoppingItem[] = [];
    lowStockPantry.forEach((item) => {
      const exists = shoppingItems.find(
        (sh) => sh.name.toLowerCase() === item.name.toLowerCase() && !sh.checked
      );
      if (!exists) {
        newShoppingItems.push({
          id: `replenish_${item.id}_${Date.now()}`,
          name: item.name,
          checked: false,
          quantity: `${item.quantity} ${item.unit}`,
          category: item.category,
          fromPantryDepletion: true,
          price: item.price || 3.50
        });
      }
    });

    if (newShoppingItems.length > 0) {
      if (currentUser) {
        try {
          const batch = writeBatch(db);
          newShoppingItems.forEach((item) => {
            const docRef = doc(db, "users", currentUser.uid!, "shopping", item.id);
            batch.set(docRef, item);
          });
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${currentUser.uid}/shopping`);
        }
      } else {
        setShoppingItems((prev) => [...newShoppingItems, ...prev]);
      }
      alert(`Automatically replenished ${newShoppingItems.length} low stock items to your checklist!`);
    } else {
      alert("All low stock items are already present in your shopping checklist.");
    }
  };

  // Click handler to get missing item checklist additions
  const handleAddMissingToShoppingList = async (missingIngredients: string[]) => {
    const itemsToAdd = missingIngredients.map((ing, idx) => ({
      id: `missing_${Date.now()}_${idx}`,
      name: ing,
      checked: false,
      quantity: "1 unit",
      category: "Other",
      fromPantryDepletion: false,
      price: 2.50
    }));

    if (currentUser) {
      try {
        const batch = writeBatch(db);
        itemsToAdd.forEach((item) => {
          const docRef = doc(db, "users", currentUser.uid!, "shopping", item.id);
          batch.set(docRef, item);
        });
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${currentUser.uid}/shopping`);
      }
    } else {
      setShoppingItems((prev) => [...itemsToAdd, ...prev]);
    }
  };

  const totalExpiring = pantryItems.filter((i) => i.status === "expiring").length;

  if (loadingAuth || syncingMigration) {
    return (
      <div className="min-h-screen bg-[#fcf9f8] flex flex-col items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-[#006e1c]/10 border-t-[#006e1c] rounded-full animate-spin mx-auto" />
          <p className="font-sans font-bold text-xs text-gray-500 uppercase tracking-widest animate-pulse">
            {syncingMigration ? "🌿 Syncing Offline Data to Cloud..." : "☘️ Restoring Smart Pantry..."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fcf9f8] flex flex-col items-center">
      
      {/* Dynamic sticky header bar representing profile info */}
      <header className="w-full max-w-[600px] z-50 bg-[#fcf9f8]/95 backdrop-blur-md sticky top-0 flex items-center justify-between px-5 py-3 border-b border-[#eae7e7]/40 shadow-xs">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-[#006e1c] flex items-center justify-center text-white shadow-xs">
            <span className="material-symbols-outlined font-normal text-2xl select-none">
              kitchen
            </span>
          </div>
          <span className="font-sans font-black text-lg text-[#1b1c1c] tracking-tight">
            AI Pantry
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {currentUser ? (
            <button
              onClick={() => logOut()}
              title={`Sign Out of ${currentUser.displayName}`}
              className="w-8 h-8 rounded-full overflow-hidden border border-[#006e1c]/40 cursor-pointer hover:scale-105 active:scale-95 transition-all shrink-0"
            >
              <img
                alt="Profile"
                src={currentUser.photoURL || INITIAL_PROFILE.avatarUrl}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </button>
          ) : (
            <button
              onClick={handleGoogleSignIn}
              className="text-[10px] uppercase font-black text-[#006e1c] bg-[#006e1c]/5 hover:bg-[#006e1c]/10 border border-[#006e1c]/15 rounded-lg px-2.5 py-1.5 transition-all active:scale-95 shrink-0"
              title="Sync Cloud DB"
            >
              Sync
            </button>
          )}

          {/* Header Plus Button */}
          <button
            onClick={() => {
              const event = new CustomEvent("header-add-item-click");
              window.dispatchEvent(event);
            }}
            className="w-10 h-10 rounded-full bg-[#006e1c] hover:bg-[#005313] text-white flex items-center justify-center font-bold text-lg cursor-pointer transition-all active:scale-95 shadow-md shadow-emerald-200/40 shrink-0"
            title="Quick Add Item"
          >
            <span className="material-symbols-outlined font-normal text-xl leading-none select-none">
              add
            </span>
          </button>
        </div>
      </header>

      {/* Expiry alerts browser toast / banner notification */}
      <AnimatePresence>
        {expiredAlertItems.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -40, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95, y: -25, transition: { duration: 0.2 } }}
            className="w-full max-w-[560px] mx-auto mt-4 px-5 z-40"
          >
            <div className="bg-red-50 border-2 border-red-100 rounded-2xl p-4 shadow-xl flex gap-3 items-start relative overflow-hidden">
              <div className="absolute right-0 top-0 w-24 h-24 bg-red-150/20 rounded-full -mr-10 -mt-10 pointer-events-none" />
              
              <div className="w-10 h-10 rounded-xl bg-[#cc2d1a] text-white flex items-center justify-center shrink-0 shadow-md shadow-red-200">
                <AlertTriangle size={20} className="animate-bounce" />
              </div>
              
              <div className="flex-1 space-y-1">
                <h4 className="font-sans font-black text-[11px] text-red-900 tracking-wider uppercase">Pantry Expiry Alert</h4>
                <p className="font-sans text-xs text-red-700 leading-relaxed font-semibold">
                  The following items in your pantry have expired:{" "}
                  <span className="font-black text-red-900">
                    {expiredAlertItems.join(", ")}
                  </span>
                  . Clean them out or replace them to protect your eco-health!
                </p>
                <div className="pt-2 flex gap-2">
                  <button
                    onClick={() => {
                      setActiveTab(1);
                      setExpiredAlertItems([]);
                    }}
                    className="px-3.5 py-1.5 bg-red-650 hover:bg-red-700 text-white rounded-xl font-bold text-[10px] tracking-wide uppercase transition-all duration-150 active:scale-95 cursor-pointer"
                    style={{ backgroundColor: "#006e1c" }}
                  >
                    Manage Pantry
                  </button>
                  <button
                    onClick={() => setExpiredAlertItems([])}
                    className="px-3.5 py-1.5 bg-white hover:bg-red-100/55 border border-red-205 text-red-700 rounded-xl font-bold text-[10px] tracking-wide uppercase transition-all duration-150 active:scale-95 cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
              
              <button
                onClick={() => setExpiredAlertItems([])}
                className="text-red-400 hover:text-red-700 p-1.5 rounded-full hover:bg-red-100/50 transition-colors absolute right-2 top-2 cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Container screen mapping */}
      <main className="w-full max-w-[600px] px-5 py-5 pb-32">
        {activeTab === 0 && (
          <HomeTab
            pantryItems={pantryItems}
            onNavigateToTab={setActiveTab}
            onRequestScan={() => setActiveTab(1)}
            expiringThreshold={expiringThreshold}
            onAddItem={handleAddItem}
            onAddShoppingItem={handleAddShoppingItem}
          />
        )}

        {activeTab === 1 && (
          <PantryTab
            items={pantryItems}
            onAddItem={handleAddItem}
            onUpdatePercent={handleUpdatePercent}
            onDeleteItem={handleDeleteItem}
            onBulkAdd={handleBulkAdd}
          />
        )}

        {activeTab === 2 && (
          <ShoppingTab
            items={shoppingItems}
            onToggleCheck={handleToggleShoppingCheck}
            onAddItem={handleAddShoppingItem}
            onDeleteItem={handleDeleteShoppingItem}
            onClearChecked={handleClearCheckedShopping}
            onAutoReplenish={handleAutoReplenish}
            onUpdatePrice={handleUpdateShoppingItemPrice}
          />
        )}

        {activeTab === 3 && (
          <BudgetTab
            shoppingItems={shoppingItems}
            budgetLimit={budgetLimit}
            onUpdateBudgetLimit={handleUpdateBudgetLimit}
            onNavigateToTab={setActiveTab}
          />
        )}

        {activeTab === 4 && (
          <SettingsTab
            expiringThreshold={expiringThreshold}
            onUpdateExpiringThreshold={setExpiringThreshold}
            ecoUnit={ecoUnit}
            onUpdateEcoUnit={setEcoUnit}
            audioNotifications={audioNotifications}
            onUpdateAudioNotifications={setAudioNotifications}
            onResetData={handleResetData}
            pantryItems={pantryItems}
            onTriggerTestExpiration={handleTriggerTestExpiration}
            currentUser={currentUser}
            totalWastePrevented={totalWastePrevented}
          />
        )}
      </main>

      {/* Subtle Floating Non-Blocking Notification Toasts Stack */}
      <div className="fixed bottom-20 right-4 z-50 flex flex-col gap-2 max-w-[325px] pointer-events-none">
        <AnimatePresence>
          {activeToasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 15, scale: 0.93 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.93 }}
              className="pointer-events-auto bg-[#1b1c1c]/95 backdrop-blur-md text-white rounded-2xl p-4 shadow-xl border border-white/10 flex items-start gap-3 w-[295px]"
            >
              <div className="w-8 h-8 rounded-xl bg-orange-500/10 text-orange-400 flex items-center justify-center shrink-0">
                <AlertTriangle size={15} className="animate-pulse" />
              </div>
              
              <div className="flex-1 space-y-1">
                <h5 className="font-sans font-black text-[9px] text-[#94f990] uppercase tracking-wider leading-none">Pantry Alert</h5>
                <p className="font-sans text-xs text-slate-100 leading-snug">
                  <strong>{toast.name}</strong> has transitioned to <span className="text-red-400 font-bold">expired</span>.
                </p>
                <div className="flex items-center gap-2 pt-1.5 font-sans font-bold text-[9px] leading-none select-none">
                  <button
                    onClick={() => {
                      handleAddShoppingItem(toast.name, "1 unit", "Expired Recovery");
                      setActiveToasts((prev) => prev.filter((t) => t.id !== toast.id));
                    }}
                    className="text-[#94f990] hover:text-white uppercase transition-colors tracking-wide cursor-pointer"
                  >
                    + Shopping List
                  </button>
                  <span className="text-white/20">|</span>
                  <button
                    onClick={() => setActiveToasts((prev) => prev.filter((t) => t.id !== toast.id))}
                    className="text-gray-400 hover:text-white uppercase transition-colors tracking-wide cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {authError && (
          <AuthErrorModal
            isOpen={!!authError}
            onClose={() => setAuthError(null)}
            onRetry={handleGoogleSignIn}
            errorType={authError}
          />
        )}
      </AnimatePresence>

      {/* Fixed bottom navigation bars */}
      <nav className="fixed bottom-0 z-50 left-1/2 -translate-x-1/2 w-full max-w-[600px] bg-white border-t border-[#eae7e7] px-2 py-2 flex justify-around items-center h-16 shadow-lg rounded-t-2xl">
        <button
          onClick={() => {
            setActiveTab(0);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className={`flex flex-col items-center justify-center flex-1 h-full cursor-pointer relative ${
            activeTab === 0 ? "text-[#006e1c]" : "text-gray-400 hover:text-slate-600"
          }`}
        >
          <span className="material-symbols-outlined text-xl sm:text-2xl" style={{ fontVariationSettings: ` 'FILL' ${activeTab === 0 ? 1 : 0} ` }}>
            home
          </span>
          <span className="text-[10px] font-bold mt-0.5 font-sans">Home</span>
          {activeTab === 0 && <span className="absolute bottom-1 w-1 h-1 bg-[#006e1c] rounded-full" />}
        </button>

        <button
          onClick={() => {
            setActiveTab(1);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className={`flex flex-col items-center justify-center flex-1 h-full cursor-pointer relative ${
            activeTab === 1 ? "text-[#006e1c]" : "text-gray-400 hover:text-slate-600"
          }`}
        >
          <span className="material-symbols-outlined text-xl sm:text-2xl" style={{ fontVariationSettings: ` 'FILL' ${activeTab === 1 ? 1 : 0} ` }}>
            inventory_2
          </span>
          <span className="text-[10px] font-bold mt-0.5 font-sans">Pantry</span>
          {activeTab === 1 && <span className="absolute bottom-1 w-1 h-1 bg-[#006e1c] rounded-full" />}
        </button>

        <button
          onClick={() => {
            setActiveTab(2);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className={`flex flex-col items-center justify-center flex-1 h-full cursor-pointer relative ${
            activeTab === 2 ? "text-[#006e1c]" : "text-gray-400 hover:text-slate-600"
          }`}
        >
          <span className="material-symbols-outlined text-xl sm:text-2xl" style={{ fontVariationSettings: ` 'FILL' ${activeTab === 2 ? 1 : 0} ` }}>
            shopping_cart
          </span>
          <span className="text-[10px] font-bold mt-0.5 font-sans">Shopping</span>
          {activeTab === 2 && <span className="absolute bottom-1 w-1 h-1 bg-[#006e1c] rounded-full" />}
        </button>

        <button
          onClick={() => {
            setActiveTab(3);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className={`flex flex-col items-center justify-center flex-1 h-full cursor-pointer relative ${
            activeTab === 3 ? "text-[#006e1c]" : "text-gray-400 hover:text-slate-600"
          }`}
        >
          <span className="material-symbols-outlined text-xl sm:text-2xl" style={{ fontVariationSettings: ` 'FILL' ${activeTab === 3 ? 1 : 0} ` }}>
            account_balance_wallet
          </span>
          <span className="text-[10px] font-bold mt-0.5 font-sans">Budget</span>
          {activeTab === 3 && <span className="absolute bottom-1 w-1 h-1 bg-[#006e1c] rounded-full" />}
        </button>

        <button
          onClick={() => {
            setActiveTab(4);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className={`flex flex-col items-center justify-center flex-1 h-full cursor-pointer relative ${
            activeTab === 4 ? "text-[#006e1c]" : "text-gray-400 hover:text-slate-600"
          }`}
        >
          <span className="material-symbols-outlined text-xl sm:text-2xl" style={{ fontVariationSettings: ` 'FILL' ${activeTab === 4 ? 1 : 0} ` }}>
            grid_view
          </span>
          <span className="text-[10px] font-bold mt-0.5 font-sans">More</span>
          {activeTab === 4 && <span className="absolute bottom-1 w-1 h-1 bg-[#006e1c] rounded-full" />}
        </button>
      </nav>
    </div>
  );
}
