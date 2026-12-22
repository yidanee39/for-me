export interface Design {
  paper: string
  font: string
  envelope: string
  stamp: string
}

export interface Draft extends Design {
  body: string
  fromName: string
  /** YYYY-MM-DD */
  openOn: string
}

export interface Letter extends Design {
  id: string
  /** 개봉일 전에는 서버가 내용을 주지 않으므로 null */
  body: string | null
  fromName: string
  createdAt: string
  openAt: string
  openedAt: string | null
  shareToken: string | null
}
