(function () {
  const firebaseConfig = {
    apiKey: "AIzaSyBIVECu-cDUruddcXd8MYAM-B2qcV7BoCA",
    authDomain: "final-assignment-e549a.firebaseapp.com",
    databaseURL: "https://final-assignment-e549a-default-rtdb.firebaseio.com/",
    projectId: "final-assignment-e549a",
    storageBucket: "final-assignment-e549a.firebasestorage.app",
    messagingSenderId: "356269318747",
    appId: "1:356269318747:web:1380b38e7229cc08c5157e",
    measurementId: "G-5GLEET6V9Q",
  };

  firebase.initializeApp(firebaseConfig);
  window.FB_CMS = {
    auth: firebase.auth(),
    db: firebase.database(),
  };
})();
