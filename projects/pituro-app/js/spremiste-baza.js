// Pravo spremište: Firebase prijava i Firestore. Isti oblik kao spremiste-ogled.js. Tko što smije odlučuje firestore.rules.
import * as F from '../vendor/firebase.js';

export const baza = ({emulator, ...postavke}) => {
  const a = F.initializeApp(postavke), auth = F.initializeAuth(a, {persistence: [F.indexedDBLocalPersistence, F.browserLocalPersistence]});
  // Podaci ostaju i na uređaju, pa kalendar radi i u podrumu bez signala.
  const db = F.initializeFirestore(a, {localCache: F.persistentLocalCache({tabManager: F.persistentMultipleTabManager()})});
  auth.languageCode = 'hr';
  if (emulator) { F.connectAuthEmulator(auth, 'http://127.0.0.1:9099', {disableWarnings: true}); F.connectFirestoreEmulator(db, '127.0.0.1', 8080) }

  let javi = () => {}, staniOsobu = () => {}, zatvoreno = false;
  const zbirka = z => F.collection(db, z), zapis = (z, id) => F.doc(db, z, id);
  const mail = () => auth.currentUser.email.toLowerCase();
  const ocisti = async () => { if (zatvoreno) return; zatvoreno = true; staniOsobu(); try { await F.terminate(db); await F.clearIndexedDbPersistence(db) } catch (e) { console.warn('Podaci na uređaju nisu obrisani', e) } };

  const obradi = korisnik => {
    staniOsobu(); staniOsobu = () => {};
    if (!korisnik) return javi({stanje: 'odjavljen'});
    const email = korisnik.email.toLowerCase();
    if (!korisnik.emailVerified) return javi({stanje: 'potvrda', email});
    javi({stanje: 'ucitavanje', email});
    let unutra = false;
    staniOsobu = F.onSnapshot(zapis('ljudi', email), {includeMetadataChanges: true}, async s => {
      // Dok poslužitelj ne potvrdi članstvo, odbio bi i čitanje poslova.
      if (!unutra && s.metadata.hasPendingWrites) return;
      unutra = s.exists() && s.data().aktivan;
      if (unutra) return javi({stanje: 'prijavljen', email, ja: {id: email, ...s.data()}});
      if (s.metadata.fromCache) return s.exists() ? null : javi({stanje: 'ucitavanje', email, bezSignala: !navigator.onLine});
      if (s.exists()) { javi({stanje: 'nema-pristupa', email}); return ocisti() }
      try { const f = await F.getDocFromServer(zapis('firma', 'vlasnik')); javi({stanje: f.exists() ? 'nema-pristupa' : 'prvi', email}) }
      catch { javi({stanje: 'greska', email}) }
    }, () => javi({stanje: 'greska', email}));
  };

  return {
    ogled: false,
    naSesiju(f) { javi = f; F.onAuthStateChanged(auth, obradi) },
    prijava: (e, l) => F.signInWithEmailAndPassword(auth, e, l),
    async registracija(e, l) { const {user} = await F.createUserWithEmailAndPassword(auth, e, l); await F.sendEmailVerification(user) },
    ponovnoPosalji: () => F.sendEmailVerification(auth.currentUser),
    async potvrdi() { await auth.currentUser.reload(); if (!auth.currentUser.emailVerified) return false; await auth.currentUser.getIdToken(true); obradi(auth.currentUser); return true },
    zaboravljena: e => F.sendPasswordResetEmail(auth, e),
    async odjava() { staniOsobu(); await F.signOut(auth); await ocisti(); location.replace(location.pathname) },
    postaniVlasnik(ime) {
      const b = F.writeBatch(db);
      b.set(zapis('firma', 'vlasnik'), {uid: auth.currentUser.uid});
      b.set(zapis('ljudi', mail()), {ime, telefon: '', uloga: 'vlasnik', aktivan: true, boja: 'crna'});
      return b.commit();
    },
    /** `samo` je e-mail radnika: baza mu ionako ne da tuđe poslove, pa se traže samo njegovi. */
    slusaj: (z, f, greska, samo) => F.onSnapshot(samo ? F.query(zbirka(z), F.where('ljudi', 'array-contains', samo)) : zbirka(z), s => f(s.docs.map(d => { const x = d.data({serverTimestamps: 'estimate'}); return {...x, id: d.id, nastao: x.nastao?.toMillis?.() ?? 0} })), greska),
    async novi(z, x, id) {
      if (z === 'ljudi') { await F.setDoc(zapis(z, id), x); return id }
      return (await F.addDoc(zbirka(z), {...x, nastao: F.serverTimestamp()})).id;
    },
    izmijeni: (z, id, dio) => F.updateDoc(zapis(z, id), dio),
    obrisi: (z, id) => F.deleteDoc(zapis(z, id)),
    /** Isti upit uvijek daje isti zapis posla, pa dvoje ljudi ne može napraviti dva posla. */
    async pretvori(upit, posao) {
      const b = F.writeBatch(db), id = 'upit-' + upit;
      b.set(zapis('poslovi', id), {...posao, nastao: F.serverTimestamp()}); b.update(zapis('upiti', upit), {status: 'posao'});
      await b.commit(); return id;
    }
  };
};
