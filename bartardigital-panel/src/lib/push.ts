let foregroundBound = false;

export async function enableWebPush(appName:"admin"|"seller",register:(token:string)=>Promise<unknown>):Promise<string>{
  if(typeof window==="undefined"||!("Notification" in window)||!("serviceWorker" in navigator)) throw new Error("مرورگر شما Push Notification را پشتیبانی نمی‌کند.");
  const permission=await Notification.requestPermission();
  if(permission!=="granted") throw new Error("اجازه نمایش اعلان در مرورگر داده نشد.");
  const config={apiKey:process.env.NEXT_PUBLIC_FIREBASE_API_KEY,authDomain:process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,projectId:process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,storageBucket:process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,messagingSenderId:process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,appId:process.env.NEXT_PUBLIC_FIREBASE_APP_ID};
  const vapidKey=process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;
  if(!config.apiKey||!config.projectId||!config.messagingSenderId||!config.appId||!vapidKey) throw new Error("تنظیمات Firebase وب کامل نشده است.");
  const[{initializeApp,getApps},{getMessaging,getToken,onMessage}]=await Promise.all([import("firebase/app"),import("firebase/messaging")]);
  const app=getApps().length?getApps()[0]:initializeApp(config);
  const messaging=getMessaging(app);
  const sw=await navigator.serviceWorker.register("/firebase-messaging-sw.js",{scope:"/"});
  const token=await getToken(messaging,{vapidKey,serviceWorkerRegistration:sw});
  if(!token) throw new Error("توکن Push از Firebase دریافت نشد.");
  await register(token);
  localStorage.setItem(`bd_push_enabled_${appName}`,"1");
  if(!foregroundBound){
    foregroundBound=true;
    onMessage(messaging,(payload)=>{
      const title=payload.notification?.title||payload.data?.title||"برتر دیجیتال";
      const body=payload.notification?.body||payload.data?.body||"رویداد جدید";
      const actionUrl=payload.data?.action_url||"/notifications";
      window.dispatchEvent(new CustomEvent("bd-notification-received",{detail:payload}));
      if(Notification.permission==="granted"&&document.visibilityState==="visible"){
        const notification=new Notification(title,{body,icon:"/icon.svg",dir:"rtl",lang:"fa",tag:payload.data?.entity_id||undefined});
        notification.onclick=()=>{window.focus();window.location.assign(actionUrl);notification.close()};
      }
    });
  }
  return token;
}
