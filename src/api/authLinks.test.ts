import { describe, expect, it } from 'vitest'
import { parseCallbackUrl, signInRedirectUrl, SITE_URL } from './authLinks'

describe('signInRedirectUrl', () => {
  it('points each platform where its link can open', () => {
    expect(signInRedirectUrl('web', 'http://localhost:5173')).toBe('http://localhost:5173/auth/callback')
    expect(signInRedirectUrl('ios', 'tauri://localhost')).toBe(`${SITE_URL}/auth/callback`)
    expect(signInRedirectUrl('mac', 'tauri://localhost')).toBe('dailychecks://auth/callback')
  })
})

describe('parseCallbackUrl', () => {
  it('reads the code from web, Universal Link and custom-scheme callbacks', () => {
    expect(parseCallbackUrl('https://daily-checks.app/auth/callback?code=abc')).toEqual({ code: 'abc' })
    expect(parseCallbackUrl('http://localhost:5173/auth/callback/?code=abc')).toEqual({ code: 'abc' })
    expect(parseCallbackUrl('dailychecks://auth/callback?code=abc')).toEqual({ code: 'abc' })
  })

  it('reports errors from the query or the fragment', () => {
    expect(parseCallbackUrl('dailychecks://auth/callback?error=access_denied&error_description=Email+link+is+invalid')).toEqual({
      error: 'Email link is invalid',
    })
    expect(parseCallbackUrl('https://daily-checks.app/auth/callback#error=access_denied')).toEqual({ error: 'access_denied' })
  })

  it('ignores anything that is not a sign-in callback', () => {
    expect(parseCallbackUrl('https://daily-checks.app/?code=abc')).toBeNull()
    expect(parseCallbackUrl('dailychecks://other?code=abc')).toBeNull()
    expect(parseCallbackUrl('https://daily-checks.app/auth/callback')).toBeNull()
    expect(parseCallbackUrl('not a url')).toBeNull()
  })
})
