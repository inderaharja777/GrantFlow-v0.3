/* ==================================
   GRANTFLOW - SUPABASE CONNECTION
================================== */

const SUPABASE_URL = "https://dpmqnvezksggrhcfsenf.supabase.co";

const SUPABASE_KEY = "sb_publishable_n2ZBzwOUGi64Xyu6FnTqwA_sRpTLI4R";

const grantflowDB = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// Supaya bisa digunakan file JS lainnya
window.grantflowDB = grantflowDB;

console.log("GrantFlow: Supabase client initialized");
