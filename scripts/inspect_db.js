const { initializeApp } = require('firebase/app');
const { getFirestore, collection, getDocs } = require('firebase/firestore');

const firebaseConfig = {
  projectId:         "wish-me-invites",

  authDomain:        "wish-me-invites.firebaseapp.com",
  messagingSenderId: "142252643071",
  measurementId:     "G-5WG677KTSX",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

getDocs(collection(db, "templates")).then((snap) => {
  console.log("Templates count:", snap.size);
  snap.forEach((doc) => {
    const data = doc.data();
    console.log(`ID: ${doc.id}`);
    console.log(`  Name: ${data.name}`);
    console.log(`  isPremium: ${data.isPremium}`);
    console.log(`  Price: ${data.price}`);
    console.log(`  Status: ${data.status}`);
    console.log(`  Tags: ${JSON.stringify(data.tags)}`);
  });
}).catch(console.error);
