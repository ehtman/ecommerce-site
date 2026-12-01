/**
 * src/components/product/FilterSidebar.jsx – the shop's filters: category, price, rating,
 * brand and "in stock only".
 *
 * WHAT: <FilterSidebar params={params} setParam={setParam} brands={brands} onClear={…} />
 * HOW:  The sidebar owns NO filter state. It READS the current filters from the URL
 *       (`params`, a URLSearchParams) and CHANGES them with `setParam(name, value)`.
 *       The URL is the single source of truth, so a filtered shop page can be bookmarked,
 *       shared, reloaded or navigated with Back/Forward, and it looks exactly the same.
 * PRICES are debounced (useDebouncedParam): typing "5000" writes ONE ?minPrice=5000 to
 *       the URL after a short pause, not four (5, 50, 500, 5000).
 * USED BY: pages/public/ShopPage.jsx (in a column on desktop, in a drawer on phones).
 * SEE: docs/concepts/12-url-state-and-debouncing.md
 */
import { useId } from 'react';
import { useSelector } from 'react-redux';
import { childCategories, selectCategories, topCategories } from '../../store/slices/categorySlice';
import { useDebouncedParam } from '../../hooks/useDebounce';
import { RATING_FILTERS } from '../../utils/constants';
import { cn } from 'cn';
import { Button as UIButton } from '@/components/ui/button';
import { Input as UIInput } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';

// Category options: shadcn ghost buttons laid out like a list; the selected one is blue
const optionClass = 'h-auto w-full justify-start px-2 py-1.5 text-left';
const activeClass = 'bg-blue-50 text-primary hover:bg-blue-50 hover:text-primary';

// Small heading used above each filter group
function GroupTitle({ children, id }) {
  return (
    <h3 id={id} className="mb-2 text-sm tracking-wide text-gray-500 uppercase">
      {children}
    </h3>
  );
}

export default function FilterSidebar({ params, setParam, brands = [], onClear }) {
  const categories = useSelector(selectCategories);
  const current = params.get('category') || ''; // the selected category's slug ('' = all)
  // useId() makes ids that are unique even when the sidebar is rendered twice (desktop column
  // + phone drawer), so every aria-labelledby points at the right heading.
  const id = useId();

  // Each price box: what is typed (draft) vs. what is in the URL (the applied filter)
  const [minPrice, setMinPrice] = useDebouncedParam(params.get('minPrice') || '', (value) =>
    setParam('minPrice', value),
  );
  const [maxPrice, setMaxPrice] = useDebouncedParam(params.get('maxPrice') || '', (value) =>
    setParam('maxPrice', value),
  );

  // One category button. Children are indented. aria-pressed tells assistive tech which
  // category is currently ON (a "toggle button").
  const categoryButton = (category, isChild = false) => (
    <UIButton
      key={category._id}
      type="button"
      variant="ghost"
      onClick={() => setParam('category', category.slug)}
      aria-pressed={current === category.slug}
      className={cn(
        optionClass,
        isChild ? 'pl-5 font-normal' : 'font-medium',
        current === category.slug && activeClass,
      )}
    >
      {category.name}
    </UIButton>
  );

  return (
    <div className="space-y-6">
      {/* ---- Category (two levels: parent, then its children) ---- */}
      <section aria-labelledby={`${id}-category`}>
        <GroupTitle id={`${id}-category`}>Category</GroupTitle>
        <UIButton
          type="button"
          variant="ghost"
          onClick={() => setParam('category', '')} // '' removes ?category from the URL
          aria-pressed={!current}
          className={cn(optionClass, 'font-medium', !current && activeClass)}
        >
          All products
        </UIButton>
        {topCategories(categories).map((parent) => (
          <div key={parent._id}>
            {categoryButton(parent)}
            {childCategories(categories, parent._id).map((child) => categoryButton(child, true))}
          </div>
        ))}
      </section>

      {/* ---- Price range (whole rupees) ---- */}
      <section aria-labelledby={`${id}-price`}>
        <GroupTitle id={`${id}-price`}>Price (Rs)</GroupTitle>
        <div className="flex items-center gap-2">
          <UIInput
            type="number"
            min="0"
            inputMode="numeric" // phones show a number keypad
            placeholder="Min"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            className="bg-white"
            aria-label="Minimum price"
          />
          <span className="text-gray-400" aria-hidden="true">
            –
          </span>
          <UIInput
            type="number"
            min="0"
            inputMode="numeric"
            placeholder="Max"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className="bg-white"
            aria-label="Maximum price"
          />
        </div>
      </section>

      {/* ---- Minimum rating: radio buttons = exactly one choice ---- */}
      <fieldset>
        <legend className="mb-2 text-sm tracking-wide text-gray-500 uppercase">Rating</legend>
        {RATING_FILTERS.map((r) => (
          <label key={r} className="flex cursor-pointer items-center gap-2 py-1 text-sm">
            <input
              type="radio"
              name={`${id}-rating`} // same name = one group (only one can be checked)
              checked={params.get('rating') === String(r)} // URL values are always strings
              onChange={() => setParam('rating', String(r))}
              className="accent-primary"
            />
            {r}★ & up
          </label>
        ))}
        {params.get('rating') && (
          <UIButton
            type="button"
            variant="link"
            onClick={() => setParam('rating', '')}
            className="h-auto p-0 text-xs"
          >
            Any rating
          </UIButton>
        )}
      </fieldset>

      {/* ---- Brand (only when the server knows some brands) ---- */}
      {brands.length > 0 && (
        <section aria-labelledby={`${id}-brand`}>
          <GroupTitle id={`${id}-brand`}>Brand</GroupTitle>
          <NativeSelect
            value={params.get('brand') || ''}
            onChange={(e) => setParam('brand', e.target.value)}
            wrapperClassName="w-full"
            className="bg-white"
            aria-label="Brand"
          >
            <option value="">All brands</option>
            {brands.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </NativeSelect>
        </section>
      )}

      {/* ---- In stock only: the server reads ?inStock=true ---- */}
      <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
        <input
          type="checkbox"
          checked={params.get('inStock') === 'true'}
          onChange={(e) => setParam('inStock', e.target.checked ? 'true' : '')}
          className="h-4 w-4 accent-primary"
        />
        In stock only
      </label>

      <UIButton type="button" variant="link" onClick={onClear} className="h-auto p-0">
        Clear all filters
      </UIButton>
    </div>
  );
}
