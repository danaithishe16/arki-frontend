"use client"

import { useEffect, useState } from "react"

import { api, ApiError } from "@/lib/api"

export interface ApiState<T> {
  data: T | null
  error: ApiError | null
  loading: boolean
}

/**
 * Load one GET endpoint for a component. Pass `null` as the path to skip the call (for example when the user
 * lacks the permission): the state is then {data: null, loading: false}.
 */
export function useApi<T>(path: string | null, query?: Record<string, string | number | boolean>): ApiState<T> {
  const key = path ? path + JSON.stringify(query ?? {}) : null
  const [state, setState] = useState<ApiState<T>>({ data: null, error: null, loading: !!path })

  useEffect(() => {
    if (!path) {
      setState({ data: null, error: null, loading: false })
      return
    }
    let cancelled = false
    setState((s) => ({ ...s, loading: true, error: null }))
    api<T>(path, { query })
      .then((data) => !cancelled && setState({ data, error: null, loading: false }))
      .catch(
        (error) =>
          !cancelled &&
          setState({
            data: null,
            error: error instanceof ApiError ? error : new ApiError(0, "ERROR", String(error)),
            loading: false,
          }),
      )
    return () => {
      cancelled = true
    }
    // `key` captures path + query; the object identity of `query` must not re-trigger the request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return state
}
