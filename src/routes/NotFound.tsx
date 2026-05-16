import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center bg-bg px-6 text-text">
      <div className="max-w-md text-center">
        <p className="text-13 uppercase tracking-widest text-text-3">404</p>
        <h1 className="mt-2 text-22 font-medium tracking-tight">
          Page not found
        </h1>
        <p className="mt-2 text-14 text-text-2">
          The path you were looking for doesn't exist in SheetBoard.
        </p>
        <Button asChild className="mt-6">
          <Link to="/boards">Back to boards</Link>
        </Button>
      </div>
    </div>
  )
}
