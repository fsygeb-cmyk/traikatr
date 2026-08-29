export type AnimeType = 'tv' | 'movie' | 'ova' | 'ona' | 'special' | 'tv_special' | 'music'
export type AnimeStatus = 'finished_airing' | 'currently_airing' | 'not_yet_aired'

export interface Character {
  name: string
  img: string
  role: string
  va?: string | null
  vaImg?: string | null
}

export interface StreamingLink {
  name: string
  url: string
}

export interface Relation {
  id: number
  title: string
  img: string
  relation: string
}

export interface Anime {
  id: number
  title: string
  titleEn: string
  titleJa: string
  titleAr: string
  img: string
  imgLarge: string
  score: number | null
  rank: number | null
  popularity: number | null
  members: number
  scoredBy: number
  episodes: number
  type: string
  status: string
  rating: string
  duration: string
  season: string | null
  year: number | null
  genres: string[]
  genreIds: number[]
  studios: string[]
  start: string
  end: string
  synopsis: string
  background: string
  trailer: string | null
  source: string | null
  broadcast: string
  nsfw: boolean
  url: string
  streaming: StreamingLink[]
  characters: Character[]
  relations: Relation[]
  /** مصدر البيانات: live = من Jikan الآن، seed = النسخة المخزّنة */
  from: 'live' | 'seed'
}
