import { useState, useEffect } from "react"

/**
 * useDebounce - 防抖 Hook
 * 延迟更新值，减少高频输入触发的 API 请求或计算
 * @param value 需要防抖的值
 * @param delay 延迟毫秒数（默认 300ms）
 */
export function useDebounce<T>(value: T, delay: number = 300): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value)

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value)
    }, delay)

    return () => {
      clearTimeout(timer)
    }
  }, [value, delay])

  return debouncedValue
}
