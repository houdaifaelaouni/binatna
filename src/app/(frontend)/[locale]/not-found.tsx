import Link from 'next/link'
export default function NotFound() {
  return (
    <div className="container-x py-24 text-center">
      <p className="text-6xl font-bold">404</p>
      <Link href="/" className="btn btn-primary mt-8">Binatna</Link>
    </div>
  )
}
