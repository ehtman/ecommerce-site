/**
 * Component tests for src/components/common/RatingStars.jsx (display + input mode).
 *
 * The input mode is a RADIO GROUP: we test it the way a keyboard or screen-reader user
 * meets it – by role ("radiogroup", "radio"), by name ("4 stars, Very good") and by keys.
 */
import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RatingStars from '../../src/components/common/RatingStars';

// A tiny parent that owns the value, like React Hook Form's Controller does in the real form
function Harness({ initial = 0, onChange = () => {}, ...props }) {
  const [value, setValue] = useState(initial);
  return (
    <RatingStars
      value={value}
      onChange={(n) => {
        setValue(n);
        onChange(n);
      }}
      label="Your rating"
      {...props}
    />
  );
}

const checkedStar = () => screen.getAllByRole('radio').find((r) => r.ariaChecked === 'true');

describe('RatingStars – display mode', () => {
  it('describes the rating as one image and shows the count', () => {
    render(<RatingStars value={4.3} count={12} />);
    expect(screen.getByRole('img', { name: 'Rated 4.3 out of 5' })).toBeInTheDocument();
    expect(screen.getByText('(12)')).toBeInTheDocument();
    expect(screen.queryByRole('radio')).not.toBeInTheDocument(); // not a control
  });
});

describe('RatingStars – input mode (radio group)', () => {
  it('renders a labelled radio group with five named stars and nothing checked', () => {
    render(<Harness />);
    const group = screen.getByRole('radiogroup', { name: 'Your rating' });
    expect(group).toBeInTheDocument();
    expect(screen.getAllByRole('radio')).toHaveLength(5);
    expect(screen.getByRole('radio', { name: '4 stars, Very good' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: '1 star, Poor' })).toBeInTheDocument();
    expect(checkedStar()).toBeUndefined();
    expect(screen.getByText('Not rated yet')).toBeInTheDocument();
  });

  it('is ONE tab stop (roving tabindex) and the arrow keys change the rating', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Harness onChange={onChange} />);

    await user.tab(); // into the group: the first star when nothing is chosen
    expect(screen.getByRole('radio', { name: '1 star, Poor' })).toHaveFocus();

    await user.keyboard('{ArrowRight}'); // 0 → 1
    expect(checkedStar()).toHaveAccessibleName('1 star, Poor');
    await user.keyboard('{ArrowRight}{ArrowUp}'); // → 3
    expect(checkedStar()).toHaveAccessibleName('3 stars, Good');
    expect(checkedStar()).toHaveFocus(); // focus follows the selection
    expect(screen.getByText('Good')).toBeInTheDocument(); // the visible word

    await user.keyboard('{ArrowLeft}{ArrowDown}'); // → 1
    expect(checkedStar()).toHaveAccessibleName('1 star, Poor');
    await user.keyboard('{ArrowLeft}'); // wraps 1 → 5
    expect(checkedStar()).toHaveAccessibleName('5 stars, Excellent');
    await user.keyboard('{ArrowRight}'); // wraps 5 → 1
    expect(checkedStar()).toHaveAccessibleName('1 star, Poor');
    await user.keyboard('{End}');
    expect(checkedStar()).toHaveAccessibleName('5 stars, Excellent');
    await user.keyboard('{Home}');
    expect(checkedStar()).toHaveAccessibleName('1 star, Poor');
    expect(onChange).toHaveBeenLastCalledWith(1);

    // Only the checked star is in the Tab order; Tab leaves the group
    const tabbable = screen.getAllByRole('radio').filter((r) => r.tabIndex === 0);
    expect(tabbable).toHaveLength(1);
    await user.tab();
    expect(document.body).toHaveFocus();
  });

  it('ignores other keys and selects the focused star with Space', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.tab();
    await user.keyboard('a');
    expect(checkedStar()).toBeUndefined();
    await user.keyboard(' '); // Space "clicks" the focused button
    expect(checkedStar()).toHaveAccessibleName('1 star, Poor');
  });

  it('selects by click and previews on hover', async () => {
    const user = userEvent.setup();
    render(<Harness initial={2} />);
    expect(checkedStar()).toHaveAccessibleName('2 stars, Fair');
    await user.hover(screen.getByRole('radio', { name: '5 stars, Excellent' }));
    expect(screen.getByText('Excellent')).toBeInTheDocument(); // preview only
    expect(checkedStar()).toHaveAccessibleName('2 stars, Fair');
    await user.unhover(screen.getByRole('radio', { name: '5 stars, Excellent' }));
    expect(screen.getByText('Fair')).toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: '4 stars, Very good' }));
    expect(checkedStar()).toHaveAccessibleName('4 stars, Very good');
  });

  it('links an error message and can be disabled', () => {
    render(
      <>
        <Harness error="Choose a rating" errorId="rating-err" disabled />
        <p id="rating-err">Choose a rating</p>
      </>,
    );
    const group = screen.getByRole('radiogroup', { name: 'Your rating' });
    expect(group).toHaveAttribute('aria-invalid', 'true');
    expect(group).toHaveAccessibleDescription('Choose a rating');
    screen.getAllByRole('radio').forEach((r) => expect(r).toBeDisabled());
  });
});
