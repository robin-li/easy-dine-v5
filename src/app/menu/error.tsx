'use client'
export default function MenuError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-orange-50">
      <div className="text-center p-6">
        <div className="text-6xl mb-4">😕</div>
        <h1 className="text-xl font-bold text-gray-800 mb-2">發生錯誤</h1>
        <p className="text-gray-600 mb-4">{error.message || '請稍後再試'}</p>
        <button onClick={reset} className="px-4 py-2 bg-orange-500 text-white rounded-lg">重試</button>
      </div>
    </div>
  )
}
