import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged
} from "firebase/auth";
import {
  getFirestore,
  collection,
  doc,
  query,
  where,
  onSnapshot,
  setDoc,
  addDoc,
  deleteDoc,
  getDocs,
  writeBatch
} from "firebase/firestore";
import firebaseConfig from "../firebase-applet-config.json";

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

export const OperationType = {
  CREATE: "create",
  UPDATE: "update",
  DELETE: "delete",
  LIST: "list",
  GET: "get",
  WRITE: "write"
};

export function handleFirestoreError(error, operationType, path) {
  const u = auth.currentUser;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u ? u.uid : null,
      email: u ? u.email : null,
      emailVerified: u ? u.emailVerified : null,
      isAnonymous: u ? u.isAnonymous : null,
      tenantId: u ? u.tenantId : null,
      providerInfo: u && u.providerData
        ? u.providerData.map(p => ({ providerId: p.providerId, email: p.email }))
        : []
    }
  };
  console.error("Firestore Error: ", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function getStandaloneUrl() {
  const url = new URL(window.location.href);
  if (url.hostname === "127.0.0.1") {
    url.hostname = "localhost";
  }
  return url.toString();
}

function isEmbeddedFrame() {
  try {
    return window.self !== window.top;
  } catch (_) {
    return true;
  }
}

const VALID_UNITS = new Set(["mixed", "div", "frac", "dec", "time", "approx", "area", "angle"]);
const VALID_PUBLISHERS = new Set(["kanghsuan", "hanlin", "nanyi"]);
const VALID_FONTS = new Set(["normal", "large", "xlarge"]);
const VALID_THEMES = new Set(["light", "dark"]);
const VALID_ACCESSORIES = new Set(["none", "cap", "glasses", "crown", "wizard", "astronaut"]);

function clampStr(val, maxLen) {
  return String(val == null ? "" : val).slice(0, maxLen);
}

function clampInt(val, min, max) {
  const n = Math.floor(Number(val) || 0);
  return Math.max(min, Math.min(max, n));
}

async function signInWithGoogle() {
  const standalone = new URL(window.location.href);
  if (standalone.hostname === "127.0.0.1") {
    standalone.hostname = "localhost";
    window.location.replace(standalone.toString());
    return { redirected: true };
  }

  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    const cred = await signInWithPopup(auth, provider);
    return { ok: true, user: cred.user };
  } catch (err) {
    const code = err && err.code ? err.code : "";
    const needsStandalone =
      isEmbeddedFrame() ||
      code === "auth/popup-blocked" ||
      code === "auth/popup-closed-by-user" ||
      code === "auth/cancelled-popup-request" ||
      code === "auth/unauthorized-domain";
    return {
      ok: false,
      code,
      message: err instanceof Error ? err.message : String(err),
      needsStandalone,
      standaloneUrl: getStandaloneUrl()
    };
  }
}

async function ensureSignedIn() {
  if (auth.currentUser) return { ok: true, user: auth.currentUser };
  return await signInWithGoogle();
}

async function signOutUser() {
  await signOut(auth);
}

function subscribeAccountData(callbacks) {
  let unsubCustom = null;
  let unsubWrong = null;
  let unsubProgress = null;

  function cleanupListeners() {
    if (unsubCustom) { unsubCustom(); unsubCustom = null; }
    if (unsubWrong) { unsubWrong(); unsubWrong = null; }
    if (unsubProgress) { unsubProgress(); unsubProgress = null; }
  }

  const unsubAuth = onAuthStateChanged(auth, (user) => {
    cleanupListeners();
    callbacks.onAuthChange(user);
    if (!user) return;

    const uid = user.uid;

    const qCustom = query(collection(db, "customQuestions"), where("ownerId", "==", uid));
    unsubCustom = onSnapshot(
      qCustom,
      (snap) => {
        const items = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          try {
            const steps = JSON.parse(d.stepsJson || "[]");
            const solver = d.solverJson ? JSON.parse(d.solverJson) : null;
            items.push({
              id: docSnap.id,
              firestoreId: docSnap.id,
              unitId: d.unitId,
              title: d.title,
              story: d.story,
              solver,
              steps,
              isCustom: true,
              createdAt: d.createdAt || ""
            });
          } catch (_) {}
        });
        items.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
        callbacks.onCustomQuestions(items);
      },
      (err) => {
        if (callbacks.onError) callbacks.onError(err, "讀取自訂題庫失敗");
        handleFirestoreError(err, OperationType.LIST, "customQuestions");
      }
    );

    const qWrong = query(collection(db, "wrongItems"), where("ownerId", "==", uid));
    unsubWrong = onSnapshot(
      qWrong,
      (snap) => {
        const items = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          try {
            const problem = JSON.parse(d.problemJson || "null");
            if (problem) {
              items.push({
                firestoreId: docSnap.id,
                questionKey: d.questionKey,
                unitId: d.unitId,
                problem,
                lastMistake: d.lastMistake || "",
                count: Number(d.count) || 1,
                savedAt: d.savedAt || ""
              });
            }
          } catch (_) {}
        });
        items.sort((a, b) => (b.count || 0) - (a.count || 0));
        callbacks.onWrongItems(items);
      },
      (err) => {
        if (callbacks.onError) callbacks.onError(err, "讀取錯題本失敗");
        handleFirestoreError(err, OperationType.LIST, "wrongItems");
      }
    );

    const progRef = doc(db, "userProgress", uid);
    unsubProgress = onSnapshot(
      progRef,
      (docSnap) => {
        callbacks.onProgress(docSnap.exists() ? docSnap.data() : null);
      },
      (err) => {
        if (callbacks.onError) callbacks.onError(err, "讀取學習進度失敗");
        handleFirestoreError(err, OperationType.GET, `userProgress/${uid}`);
      }
    );
  });

  return () => {
    cleanupListeners();
    unsubAuth();
  };
}

async function addCustomQuestion(question) {
  const authRes = await ensureSignedIn();
  if (!authRes.ok) return authRes;

  const uid = authRes.user.uid;
  const unitId = VALID_UNITS.has(question.unitId) ? question.unitId : "mixed";
  const payload = {
    ownerId: uid,
    unitId,
    title: clampStr(question.title || "自訂練習題", 120),
    story: clampStr(question.story || "", 600),
    solverJson: clampStr(question.solver ? JSON.stringify(question.solver) : "", 2000),
    stepsJson: clampStr(JSON.stringify(question.steps || []), 8000),
    createdAt: new Date().toISOString().slice(0, 40)
  };

  try {
    const ref = await addDoc(collection(db, "customQuestions"), payload);
    return { ok: true, id: ref.id };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, "customQuestions");
  }
}

async function deleteCustomQuestion(firestoreId) {
  if (!auth.currentUser) {
    const authRes = await ensureSignedIn();
    if (!authRes.ok) return authRes;
  }
  const path = `customQuestions/${firestoreId}`;
  try {
    await deleteDoc(doc(db, "customQuestions", firestoreId));
    return { ok: true };
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

async function clearAllCustomQuestions() {
  if (!auth.currentUser) {
    const authRes = await ensureSignedIn();
    if (!authRes.ok) return authRes;
  }
  const uid = auth.currentUser.uid;
  try {
    const snap = await getDocs(query(collection(db, "customQuestions"), where("ownerId", "==", uid)));
    const batch = writeBatch(db);
    snap.forEach(d => batch.delete(d.ref));
    await batch.commit();
    return { ok: true, deleted: snap.size };
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, "customQuestions");
  }
}

async function saveWrongItem(problem, lastMistake, existingItem = null) {
  if (!auth.currentUser) return { ok: false, skippedUnauth: true };
  const uid = auth.currentUser.uid;
  const unitId = VALID_UNITS.has(problem.unitId) ? problem.unitId : "mixed";
  const safeKey = clampStr(problem.id || `${unitId}-${problem.title}`, 80).replace(/[^a-zA-Z0-9_-]/g, "_") || "item";
  const docId = existingItem && existingItem.firestoreId && existingItem.firestoreId.startsWith(`${uid}_`)
    ? existingItem.firestoreId
    : `${uid}_${safeKey}`.slice(0, 120);
  const path = `wrongItems/${docId}`;

  const payload = {
    ownerId: uid,
    questionKey: clampStr(problem.id || safeKey, 120),
    unitId,
    title: clampStr(problem.title || "練習題", 120),
    story: clampStr(problem.story || "", 600),
    problemJson: clampStr(JSON.stringify(problem), 10000),
    lastMistake: clampStr(lastMistake, 200),
    count: clampInt(existingItem ? (existingItem.count || 1) + 1 : 1, 1, 9999),
    savedAt: new Date().toLocaleDateString("zh-TW").slice(0, 40)
  };

  try {
    await setDoc(doc(db, "wrongItems", docId), payload);
    return { ok: true, id: docId };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

async function deleteWrongItem(firestoreId) {
  if (!auth.currentUser) {
    const authRes = await ensureSignedIn();
    if (!authRes.ok) return authRes;
  }
  const path = `wrongItems/${firestoreId}`;
  try {
    await deleteDoc(doc(db, "wrongItems", firestoreId));
    return { ok: true };
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

async function saveUserProgress({
  stars,
  solvedTotal,
  publisher,
  fontSize,
  theme,
  dailyDate,
  dailyCount,
  dailyBonusClaimed,
  equippedAccessory,
  unlockedItems
}) {
  if (!auth.currentUser) return { ok: false, skippedUnauth: true };
  const uid = auth.currentUser.uid;
  const path = `userProgress/${uid}`;

  const safeUnlocked = Array.from(
    new Set(["none", ...(Array.isArray(unlockedItems) ? unlockedItems : [])].filter(id => VALID_ACCESSORIES.has(id)))
  ).slice(0, 10);

  const safeEquipped = VALID_ACCESSORIES.has(equippedAccessory) && safeUnlocked.includes(equippedAccessory)
    ? equippedAccessory
    : "none";

  const payload = {
    ownerId: uid,
    stars: clampInt(stars, 0, 1000000),
    solvedTotal: clampInt(solvedTotal, 0, 1000000),
    publisher: VALID_PUBLISHERS.has(publisher) ? publisher : "kanghsuan",
    fontSize: VALID_FONTS.has(fontSize) ? fontSize : "large",
    theme: VALID_THEMES.has(theme) ? theme : "light",
    dailyDate: clampStr(dailyDate || new Date().toISOString().slice(0, 10), 20),
    dailyCount: clampInt(dailyCount, 0, 1000),
    dailyBonusClaimed: Boolean(dailyBonusClaimed),
    equippedAccessory: safeEquipped,
    unlockedItems: safeUnlocked,
    updatedAt: new Date().toISOString().slice(0, 40)
  };

  try {
    await setDoc(doc(db, "userProgress", uid), payload);
    return { ok: true };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

window.AmiCloud = {
  getCurrentUser: () => auth.currentUser,
  isEmbeddedFrame,
  getStandaloneUrl,
  signInWithGoogle,
  ensureSignedIn,
  signOutUser,
  subscribeAccountData,
  addCustomQuestion,
  deleteCustomQuestion,
  clearAllCustomQuestions,
  saveWrongItem,
  deleteWrongItem,
  saveUserProgress
};
