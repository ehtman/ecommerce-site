/**
 * src/components/common/RatingStars.jsx – five stars that SHOW a rating or let you CHOOSE one.
 *
 * WHAT: Display mode: <RatingStars value={4.3} count={12} />  (product cards, review list)
 *       Input mode:   <RatingStars value={rating} onChange={setRating} label="Your rating" />
 *                     (the review form, branch 16) – rendered by <RatingInput> below.
 * WHY ONE COMPONENT? Both modes must look the same (same star, same colours). Passing
 *       `onChange` is what turns "a picture of a rating" into "a control that changes it".
 * A11Y (display): five star icons mean nothing to a screen reader, so the group gets ONE label,
 *       "Rated 4.3 out of 5" (role="img" turns the label into the group's text alternative).
 * WHERE: components/common (shared) → ProductCard, ProductDetailPage, ReviewSection.
 * SEE: docs/concepts/17-accessible-inputs-and-server-eligibility.md (why input mode is a
 *      keyboard-accessible "radio group").
 */
import { useId, useRef, useState } from 'react';
import { Star } from 'lucide-react';
import { RATING_LABELS } from '../../utils/constants';

const STARS = [1, 2, 3, 4, 5]; // the five positions, 1 = worst, 5 = best

export default function RatingStars({ value = 0, count, size = 16, onChange, ...inputProps }) {
  // Input mode (branch 16): an onChange means "the user may pick a value"
  if (onChange)
    return <RatingInput value={value} onChange={onChange} size={size} {...inputProps} />;

  // 4.3 → 4 filled stars, 4.6 → 5. Half stars would need a second icon; whole ones are enough.
  const rounded = Math.round(value);
  return (
    <div className="flex items-center gap-1">
      <div className="flex" role="img" aria-label={`Rated ${value} out of 5`}>
        {STARS.map((n) => (
          <Star
            key={n}
            size={size}
            aria-hidden="true"
            className={n <= rounded ? 'fill-accent text-accent' : 'text-gray-300'}
          />
        ))}
      </div>
      {/* count is optional; `!== undefined` so that a count of 0 still shows "(0)" */}
      {count !== undefined && <span className="text-xs text-gray-500">({count})</span>}
    </div>
  );
}

/*
 * ---------------------------------------------------------------------------------------------
 * RatingInput – the stars as a RADIO GROUP (WAI-ARIA "radio group" pattern).
 *
 * WHY A RADIO GROUP? Choosing 1 of 5 values is exactly what radio buttons do. Screen readers
 * already know how to announce "radio button, 4 stars, Very good, checked, 4 of 5", and
 * keyboard users already know the keys:
 *   Tab          → jumps INTO the group (onto the checked star) and OUT again: ONE tab stop
 *   ← ↓ / → ↑    → previous / next star (and selects it, like native radios)
 *   Home / End   → 1 star / 5 stars
 *   Space/Enter  → select the focused star (useful before anything is chosen)
 * "Roving tabindex": only ONE star has tabIndex=0 (the checked one, or the first one when
 * nothing is chosen); the others have -1. That is how the group stays a single Tab stop.
 * ---------------------------------------------------------------------------------------------
 */
export function RatingInput({
  value = 0,
  onChange,
  size = 24,
  label = 'Rating',
  error, // a validation message (shown by the form) – we only link to it for screen readers
  errorId, // the id of the element that shows `error`
  disabled = false,
}) {
  const labelId = useId(); // unique id so the group can say "my name is the text in #labelId"
  // Which star the mouse is over: a PREVIEW only, the real value changes on click
  const [hover, setHover] = useState(0);
  // useRef keeps the five <button> elements, so the keyboard handler can move focus to one
  const buttons = useRef([]);

  // Select star `n` and put the keyboard focus on it (so the next arrow press continues from it)
  const choose = (n) => {
    onChange(n);
    buttons.current[n - 1]?.focus();
  };

  const onKeyDown = (e) => {
    // The star we move FROM: the chosen one, or "before the first" when nothing is chosen yet
    const current = value || 0;
    // Each key maps to the star it should select. Arrows wrap around (5 → 1, 1 → 5) like native radios.
    const next = {
      ArrowRight: current >= 5 ? 1 : current + 1,
      ArrowUp: current >= 5 ? 1 : current + 1,
      ArrowLeft: current <= 1 ? 5 : current - 1,
      ArrowDown: current <= 1 ? 5 : current - 1,
      Home: 1,
      End: 5,
    }[e.key];
    if (!next) return; // any other key (Tab, letters…) keeps its normal behaviour
    e.preventDefault(); // stop the arrow keys from also scrolling the page
    choose(next);
  };

  const shown = hover || value; // the stars to paint gold: the preview wins while hovering
  // Roving tabindex: the checked star is the Tab stop; with no value, the first star is
  const tabStop = value >= 1 && value <= 5 ? value : 1;

  return (
    <div>
      <span id={labelId} className="mb-1.5 block text-sm font-medium">
        {label}
      </span>
      <div className="flex items-center gap-2">
        <div
          role="radiogroup"
          aria-labelledby={labelId}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          aria-disabled={disabled || undefined}
          className="flex"
        >
          {STARS.map((n) => (
            <button
              key={n}
              ref={(el) => {
                buttons.current[n - 1] = el; // remember this star's DOM element
              }}
              type="button" // never submit the form by accident
              role="radio" // tells assistive technology "this is one choice of a group"
              aria-checked={n === value} // exactly one star is checked (none before choosing)
              // The spoken name, e.g. "4 stars, Very good"
              aria-label={`${n} star${n > 1 ? 's' : ''}, ${RATING_LABELS[n]}`}
              tabIndex={n === tabStop ? 0 : -1}
              disabled={disabled}
              onClick={() => choose(n)} // a mouse click (or Space/Enter, which "click" a button)
              // The arrow keys are handled on each star (the focus is always on a star, never on
              // the group itself, which is why the group needs no tabIndex)
              onKeyDown={onKeyDown}
              onMouseEnter={() => setHover(n)} // preview: paint the stars up to this one
              onMouseLeave={() => setHover(0)} // leaving a star ends the preview
              // A visible focus ring: keyboard users must always SEE where they are
              className="rounded p-1 focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50"
            >
              <Star
                size={size}
                aria-hidden="true" // the button's aria-label already describes it
                className={n <= shown ? 'fill-accent text-accent' : 'text-gray-300'}
              />
            </button>
          ))}
        </div>
        {/* The word for the current choice, for everyone (not only screen-reader users) */}
        <span className="text-sm text-gray-600" aria-hidden="true">
          {RATING_LABELS[shown] || 'Not rated yet'}
        </span>
      </div>
    </div>
  );
}
