import type { Metadata } from "next";
import Search from "@/components/Search";
export const metadata: Metadata = { title: "Search" };
export default function Page() { return <div className="head" style={{ minHeight: "70vh" }}><h1>Search</h1><div style={{ maxWidth: 900, marginTop: 36 }}><Search sync limit={60} id="sq" /></div></div>; }
