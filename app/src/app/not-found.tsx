import { DEFAULT_TITLE } from "@/lib/title";

export default function NotFound() {
  return (
    <>
      <title>{DEFAULT_TITLE}</title>
      <p className="notice">404: page not found</p>
    </>
  );
}
