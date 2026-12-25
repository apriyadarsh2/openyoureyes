import Search from "@/components/Search";
export default function NotFound() {
  return <div className="head"><h1>No page here</h1><p className="lead">The address may have changed. Search the record instead.</p><div style={{ marginTop: 32, maxWidth: 720 }}><Search id="nf" /></div></div>;
}
