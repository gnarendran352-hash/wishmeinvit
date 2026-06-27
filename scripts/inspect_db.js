const { initializeApp } = require('firebase/app');
const { getFirestore, collection, getDocs } = require('firebase/firestore');

const firebaseConfig = {
  projectId:         "wedding-i",
  appId:             "1:142252643071:web:df0f03ad6dc86440f6b2ca",
  apiKey:            "AIzaSyDXi18niJ3Y22K4d5meTHfNGiw7eKVULMs",
  authDomain:        "wedding-i.firebaseapp.com",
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
