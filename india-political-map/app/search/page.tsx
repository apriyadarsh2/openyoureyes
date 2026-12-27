import type { Metadata } from "next";
import Search from "@/components/Search";
export const metadata: Metadata = { title: "Search", description: "Search MPs, MLAs, seats, parties and states by name, in English, Hindi and other Indian scripts." };
export default function Page() { return <div className="head" style={{ minHeight: "70vh" }}><h1>Search</h1><div style={{ maxWidth: 900, marginTop: 36 }}><Search sync limit={60} id="sq" /><p style={{marginTop:24}}><a href="/places/">Find a village, panchayat or municipal ward</a></p></div></div>; }
