'use client'
export default function AdminError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center p-6">
        <h1 className="text-xl font-bold mb-2">發生錯誤</h1>
        <p className="text-gray-600 mb-4">{error.message}</p>
        <button onClick={reset} className="px-4 py-2 bg-gray-800 text-white rounded">重試</button>
      </div>
    </div>
  )
}
