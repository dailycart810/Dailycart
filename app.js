import {initializeApp} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js";
import {getAuth,GoogleAuthProvider,signInWithPopup,createUserWithEmailAndPassword,
signInWithEmailAndPassword,signOut} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";
import {getFirestore,doc,getDoc} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";
const app=initializeApp({
apiKey:"AIzaSyBKqRM02TBqC_gyyLn5uhj0G8zWcUYK4fU",
authDomain:"dailycart-7ad82.firebaseapp.com",
projectId:"dailycart-7ad82",
storageBucket:"dailycart-7ad82.firebasestorage.app",
messagingSenderId:"1058732795333",
appId:"1:1058732795333:web:17efa11560237aae6997ac",
measurementId:"G-ZXYKGYC78X"
});
const auth=getAuth(app);
const db=getFirestore(app,"default");
const SCRIPT_URL="https://script.google.com/macros/s/AKfycbyvnBcb4bqOU4SRcXKZalTfW6yTjDnQt3YFYv_M7OCXB5d9KhujR7zv02olG-YKotyV/exec";
async function callScript(action,data={}){
const idToken=await auth.currentUser.getIdToken();
const response=await fetch(SCRIPT_URL,{
method:"POST",
headers:{"Content-Type":"text/plain;charset=utf-8"},
body:JSON.stringify({action,idToken,...data})
});
if(!response.ok)throw new Error("Server unavailable.");
const result=await response.json();
if(!result.success)throw new Error(result.message);
}
const $=id=>document.getElementById(id);
const profileOf=user=>getDoc(doc(db,"users",user.uid));
let isSignup=true, pendingUser=null, busy=false;
function message(text,type="error"){
$("message").textContent=text;
$("message").className="message show"+(type==="error"?" error":"");
}
function clearMessage(){
$("message").textContent="";
$("message").className="message";
}
function lockFields(state){
["name","email","mobile","password"].forEach(id=>$(id).disabled=state);
}
async function run(button,label,task){
if(busy)return;
busy=true;
const old=button.textContent;
button.disabled=true;
button.textContent=label;
clearMessage();
try{
await task();
}catch(error){
const errors={
"auth/email-already-in-use":"Email already registered. Please log in.",
"auth/invalid-email":"Invalid email address.",
"auth/weak-password":"Password must contain at least 8 characters.",
"auth/invalid-credential":"Email or password is incorrect.",
"auth/popup-closed-by-user":"Google sign-in cancelled.",
"auth/unauthorized-domain":"Add this domain in Firebase Authorized Domains.",
"auth/popup-blocked":"Allow popups for Google sign-in."
};
message(errors[error.code]||error.message);
}finally{
busy=false;
button.disabled=false;
button.textContent=old;
}
}
function resetOtp(){
pendingUser=null;
$("otpArea").classList.remove("show");
$("otp").value="";
lockFields(false);
}
function updateMode(){
clearMessage();
resetOtp();
$("authTitle").textContent=isSignup?"Create your account":"Welcome back";
$("authDescription").textContent=isSignup?"Join DailyCart today.":"Log in to continue to DailyCart.";
["name","mobile"].forEach(id=>{
$(id).style.display=isSignup?"block":"none";
$(id).required=isSignup;
});
$("password").minLength=isSignup?8:6;
$("password").autocomplete=isSignup?"new-password":"current-password";
$("submitButton").textContent=isSignup?"Create account":"Log in";
$("toggleButton").textContent=isSignup?"Already have an account? Login":"New to DailyCart? Sign up";
}
function showAuth(show){
$("auth").classList.toggle("show",show);
$("selection").style.display=show?"none":"block";
$("intro").style.display=show?"none":"block";
clearMessage();
window.scrollTo({top:0,behavior:"smooth"});
}
async function requestOtp(){
$("otpArea").classList.add("show");
lockFields(true);
await callScript("sendOTP",{fullName:$("name").value.trim(),mobileNumber:$("mobile").value.trim()});
message("Six-digit OTP sent to "+pendingUser.email+". Check your inbox and spam folder.","success");
}
document.querySelectorAll(".role").forEach(card=>card.addEventListener("click",()=>{
const role=card.dataset.role;
if(role!=="customer"){
alert(role==="store"?"Store registration will open in a later phase.":
"Delivery partner registration will open in a later phase.");
return;
}
isSignup=true;
updateMode();
showAuth(true);
}));
$("backButton").addEventListener("click",()=>{resetOtp();showAuth(false);});
$("toggleButton").addEventListener("click",()=>{isSignup=!isSignup;updateMode();});
$("mobile").addEventListener("input",e=>e.target.value=e.target.value.replace(/\D/g,"").slice(0,10));
$("otp").addEventListener("input",e=>e.target.value=e.target.value.replace(/\D/g,"").slice(0,6));
$("authForm").addEventListener("submit",e=>{
e.preventDefault();
const email=$("email").value.trim().toLowerCase();
const password=$("password").value;
if(isSignup){
if($("name").value.trim().length<2)return message("Enter your full name.");
if(!/^[6-9]\d{9}$/.test($("mobile").value))return message("Enter a valid 10-digit Indian mobile number.");
if(password.length<8)return message("Password must contain at least 8 characters.");
}
run($("submitButton"),isSignup?"Sending OTP…":"Logging in…",async()=>{
if(!isSignup){
const {user}=await signInWithEmailAndPassword(auth,email,password);
const profile=await profileOf(user);
if(!profile.exists()||profile.data().role!=="customer"){
await signOut(auth);
throw new Error("Signup not finished. Choose Sign up and use the same email and password.");
}
return message("Login successful. Welcome to DailyCart!","success");
}
let credential;
try{
credential=await createUserWithEmailAndPassword(auth,email,password);
}catch(error){
if(error.code!=="auth/email-already-in-use")throw error;
credential=await signInWithEmailAndPassword(auth,email,password).catch(()=>{throw error;});
if((await profileOf(credential.user)).exists()){
await signOut(auth);
throw error;
}
}
pendingUser=credential.user;
await requestOtp();
});
});
$("verifyOtpButton").addEventListener("click",()=>{
const otp=$("otp").value;
if(!/^\d{6}$/.test(otp))return message("Enter the six-digit OTP.");
if(!pendingUser)return message("Signup session missing. Please restart signup.");
run($("verifyOtpButton"),"Verifying…",async()=>{
await callScript("verifyOTP",{otp});
await signOut(auth);
isSignup=false;
updateMode();
message("Registration complete! Please log in.","success");
});
});
$("resendOtpButton").addEventListener("click",()=>{
if(!pendingUser)return message("Please restart signup.");
run($("resendOtpButton"),"Sending…",requestOtp);
});
$("googleButton").addEventListener("click",()=>run($("googleButton"),"Connecting…",async()=>{
const {user}=await signInWithPopup(auth,new GoogleAuthProvider());
if(!(await profileOf(user)).exists())await callScript("googleProfile");
message("Google sign-in successful. Welcome to DailyCart!","success");
}));
updateMode();
