const CURRENT_VERSION = "1.0.1";
const savedVersion = localStorage.getItem("site_version");
if(savedVersion !== CURRENT_VERSION){
    localStorage.removeItem("user_token");
    localStorage.clear();
    localStorage.setItem("site_version",CURRENT_VERSION);
    
}