import { describe, expect, it } from 'vitest'
import { searchParams, tagParams, updateCollectionParams } from './urlState'

describe('collection URL state', () => {
  it('resets the page and tag when a search starts', () => {
    const next = searchParams(new URLSearchParams('page=4&tag=Italian&sort=rating'), ' pizza ')
    expect(next.toString()).toBe('sort=rating&q=pizza')
  })

  it('resets search and pagination when a tag is selected', () => {
    const next = tagParams(new URLSearchParams('page=3&q=pizza&sort=name'), 'Vegan')
    expect(next.toString()).toBe('sort=name&tag=Vegan')
  })

  it('preserves unrelated state while changing sort', () => {
    const next = updateCollectionParams(new URLSearchParams('tag=Italian&page=2'), { sort: 'name', page: '' })
    expect(next.toString()).toBe('tag=Italian&sort=name')
  })
})
