/* CABUCI V13.8: scoped FCM service worker. Enrollment only, no cache or chat delivery. */
if(self.location.origin==='https://batam-go-app-git-staging-batam-go.vercel.app'){
 importScripts('/cabuci-fcm-sdk/firebase-app-compat.js','/cabuci-fcm-sdk/firebase-messaging-compat.js');
 firebase.initializeApp({apiKey:'AIzaSyAjlW6wobakRfBQsT5rxrMLyQNKFwYKgaA',authDomain:'cabuci-202627.firebaseapp.com',projectId:'cabuci-202627',storageBucket:'cabuci-202627.firebasestorage.app',messagingSenderId:'191379748683',appId:'1:191379748683:web:fee09c1dbcff9afaf41ace'});
 firebase.messaging().onBackgroundMessage(payload=>{if(payload.data?.kind==='cabuci_enrollment')return self.registration.showNotification('CABUCI',{body:'Buka CABUCI untuk menyelesaikan verifikasi perangkat.',tag:'cabuci-enrollment',silent:true});});
}
