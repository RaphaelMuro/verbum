import { Link } from 'react-router'
import type { RefString } from '@/types/content'
import { formatRef, parseRef } from '@/utils/references'
import { paths } from '@/routes/paths'
import { cx } from '@/utils/cx'

export const refPath = (ref: RefString): string => {
  const parsed = parseRef(ref)
  return parsed.chapter === undefined ? paths.book(parsed.book) : paths.reader(parsed.book, parsed.chapter, parsed.verse)
}

export const RefLink = ({ refString, short = false, className }: { refString: RefString; short?: boolean; className?: string }) => (
  <Link to={refPath(refString)} className={cx('font-serif whitespace-nowrap text-accent underline-offset-4 hover:underline', className)}>
    {formatRef(refString, short ? 'short' : 'full')}
  </Link>
)
