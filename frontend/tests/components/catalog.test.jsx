/**
 * Component tests for the catalog building blocks (branch 13):
 * PriceTag, RatingStars, QuantitySelector, Pagination, ProductCard, ProductGrid, FilterSidebar.
 *
 * Plain components get a plain render(). Components with <Link> or useSelector need the
 * router/store, so they use renderWithProviders.
 */
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PriceTag from '../../src/components/common/PriceTag';
import RatingStars from '../../src/components/common/RatingStars';
import QuantitySelector from '../../src/components/common/QuantitySelector';
import Pagination from '../../src/components/common/Pagination';
import ProductCard from '../../src/components/product/ProductCard';
import ProductGrid from '../../src/components/product/ProductGrid';
import FilterSidebar from '../../src/components/product/FilterSidebar';
import { renderWithProviders } from '../helpers/renderWithProviders';
import {
  brands,
  categories,
  leatherBoot,
  products,
  runningShoe,
  wirelessHeadphones,
} from '../msw/fixtures/catalog';

const loadedCategories = { category: { list: categories, status: 'loaded' } };

describe('PriceTag', () => {
  it('shows the price only when not on sale', () => {
    render(<PriceTag price={9000} />);
    expect(screen.getByText('Rs 9,000')).toBeInTheDocument();
    expect(screen.queryByText(/%/)).not.toBeInTheDocument();
  });

  it('shows the old price crossed out and the discount', () => {
    render(<PriceTag price={2400} compareAtPrice={3000} large />);
    expect(screen.getByText('Rs 2,400')).toHaveClass('text-3xl');
    expect(screen.getByText('Rs 3,000').tagName).toBe('S');
    expect(screen.getByText('-20%')).toBeInTheDocument();
  });
});

describe('RatingStars', () => {
  it('has one accessible label and shows the count', () => {
    render(<RatingStars value={4.5} count={12} />);
    expect(screen.getByRole('img', { name: 'Rated 4.5 out of 5' })).toBeInTheDocument();
    expect(screen.getByText('(12)')).toBeInTheDocument();
  });

  it('shows "(0)" for zero reviews and nothing when no count is given', () => {
    const { rerender } = render(<RatingStars count={0} />);
    expect(screen.getByRole('img', { name: 'Rated 0 out of 5' })).toBeInTheDocument();
    expect(screen.getByText('(0)')).toBeInTheDocument();
    rerender(<RatingStars value={3} />);
    expect(screen.queryByText(/\(/)).not.toBeInTheDocument();
  });
});

describe('QuantitySelector', () => {
  it('steps up and down through onChange', async () => {
    const onChange = vi.fn();
    render(<QuantitySelector value={2} max={5} onChange={onChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Increase quantity' }));
    expect(onChange).toHaveBeenLastCalledWith(3);
    await userEvent.click(screen.getByRole('button', { name: 'Decrease quantity' }));
    expect(onChange).toHaveBeenLastCalledWith(1);
  });

  it('cannot go below min or above max', () => {
    const { rerender } = render(<QuantitySelector value={1} max={3} onChange={() => {}} />);
    expect(screen.getByRole('button', { name: 'Decrease quantity' })).toBeDisabled();
    rerender(<QuantitySelector value={3} max={3} onChange={() => {}} />);
    expect(screen.getByRole('button', { name: 'Increase quantity' })).toBeDisabled();
  });

  it('can be disabled completely', () => {
    render(<QuantitySelector value={2} disabled onChange={() => {}} />);
    within(screen.getByRole('group', { name: 'Quantity' }))
      .getAllByRole('button')
      .forEach((b) => expect(b).toBeDisabled());
  });
});

describe('Pagination', () => {
  const numbers = () =>
    within(screen.getByRole('navigation', { name: 'Pagination' }))
      .getAllByRole('button', { name: /^Page / })
      .map((b) => b.textContent);

  it('renders nothing for a single page', () => {
    const { container } = render(<Pagination page={1} pages={1} onChange={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('shows at most 5 numbers around the current page', () => {
    const { rerender } = render(<Pagination page={1} pages={9} onChange={() => {}} />);
    expect(numbers()).toEqual(['1', '2', '3', '4', '5']);
    rerender(<Pagination page={5} pages={9} onChange={() => {}} />);
    expect(numbers()).toEqual(['3', '4', '5', '6', '7']);
    rerender(<Pagination page={9} pages={9} onChange={() => {}} />);
    expect(numbers()).toEqual(['5', '6', '7', '8', '9']);
    rerender(<Pagination page={2} pages={3} onChange={() => {}} />);
    expect(numbers()).toEqual(['1', '2', '3']);
  });

  it('marks the current page and calls onChange', async () => {
    const onChange = vi.fn();
    render(<Pagination page={2} pages={3} onChange={onChange} />);
    expect(screen.getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page');
    await userEvent.click(screen.getByRole('button', { name: 'Page 3' }));
    await userEvent.click(screen.getByRole('button', { name: 'Previous page' }));
    await userEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(onChange.mock.calls).toEqual([[3], [1], [3]]);
  });

  it('disables Previous on the first and Next on the last page', () => {
    const { rerender } = render(<Pagination page={1} pages={2} onChange={() => {}} />);
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();
    rerender(<Pagination page={2} pages={2} onChange={() => {}} />);
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
  });
});

describe('ProductCard', () => {
  it('links to the product and shows brand, rating, price and discount', () => {
    renderWithProviders(<ProductCard product={runningShoe} />);
    expect(screen.getByRole('link', { name: 'Running Shoe' })).toHaveAttribute(
      'href',
      '/product/running-shoe',
    );
    expect(screen.getByText('Nike')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Rated 4.5 out of 5' })).toBeInTheDocument();
    expect(screen.getByText('Rs 2,400')).toBeInTheDocument();
    expect(screen.getAllByText('-20%')).toHaveLength(2); // badge on the image + price tag
    // The image uses a small Cloudinary thumbnail
    expect(document.querySelector('img').getAttribute('src')).toContain('w_400,h_400');
    expect(screen.queryByText('Out of stock')).not.toBeInTheDocument();
  });

  it('shows a disclosed sample rating when customer reviews do not exist', () => {
    renderWithProviders(
      <ProductCard
        product={{
          ...leatherBoot,
          ratingAverage: 0,
          ratingCount: 0,
          sampleRatingAverage: 4.3,
          sampleRatingCount: 4,
        }}
      />,
    );

    expect(screen.getByRole('img', { name: 'Rated 4.3 out of 5' })).toBeInTheDocument();
    expect(screen.getByText('(4)')).toBeInTheDocument();
    expect(screen.getByText('Sample rating')).toBeInTheDocument();
  });

  it('shows "Out of stock" and copes with a product without brand or images', () => {
    renderWithProviders(<ProductCard product={{ ...leatherBoot, brand: '', images: [] }} />);
    // the red tag on the image + the disabled cart button (branch 14) both say it
    expect(screen.getAllByText('Out of stock')).toHaveLength(2);
    expect(
      screen.getByRole('button', { name: `${leatherBoot.name} is out of stock` }),
    ).toBeDisabled();
    expect(screen.queryByText('Bata')).not.toBeInTheDocument();
  });
});

describe('ProductGrid', () => {
  it('shows skeleton cards while loading', () => {
    renderWithProviders(<ProductGrid loading skeletons={3} />);
    expect(screen.getAllByTestId('card-skeleton')).toHaveLength(3);
  });

  it('shows one card per product', () => {
    renderWithProviders(<ProductGrid products={products.slice(0, 5)} withSidebar />);
    expect(screen.getAllByRole('article')).toHaveLength(5);
  });
});

describe('FilterSidebar', () => {
  const setup = (query = '', extra = {}) => {
    const setParam = vi.fn();
    const onClear = vi.fn();
    const utils = renderWithProviders(
      <FilterSidebar
        params={new URLSearchParams(query)}
        setParam={setParam}
        brands={brands}
        onClear={onClear}
        {...extra}
      />,
      { preloadedState: loadedCategories },
    );
    return { setParam, onClear, ...utils };
  };

  it('lists categories as a two-level tree and marks the selected one', () => {
    setup('category=men-shoes');
    expect(screen.getByRole('button', { name: 'All products' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(screen.getByRole('button', { name: 'Shoes' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Men' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Electronics' })).toBeInTheDocument();
  });

  it('changes category, rating, brand and stock through setParam', async () => {
    const { user, setParam } = setup('rating=4&inStock=true');
    await user.click(screen.getByRole('button', { name: 'Women' }));
    expect(setParam).toHaveBeenLastCalledWith('category', 'women');
    await user.click(screen.getByRole('button', { name: 'All products' }));
    expect(setParam).toHaveBeenLastCalledWith('category', '');

    expect(screen.getByRole('radio', { name: '4★ & up' })).toBeChecked();
    await user.click(screen.getByRole('radio', { name: '3★ & up' }));
    expect(setParam).toHaveBeenLastCalledWith('rating', '3');
    await user.click(screen.getByRole('button', { name: 'Any rating' }));
    expect(setParam).toHaveBeenLastCalledWith('rating', '');

    await user.selectOptions(screen.getByRole('combobox', { name: 'Brand' }), 'Sony');
    expect(setParam).toHaveBeenLastCalledWith('brand', 'Sony');

    const stock = screen.getByRole('checkbox', { name: 'In stock only' });
    expect(stock).toBeChecked();
    await user.click(stock);
    expect(setParam).toHaveBeenLastCalledWith('inStock', '');
  });

  it('checks "in stock only" → inStock=true; hides brands when there are none', async () => {
    const { user, setParam } = setup('', { brands: [] });
    expect(screen.queryByRole('combobox', { name: 'Brand' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Any rating' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('checkbox', { name: 'In stock only' }));
    expect(setParam).toHaveBeenLastCalledWith('inStock', 'true');
  });

  it('writes the price range only after typing stopped (debounced)', async () => {
    const { user, setParam } = setup('maxPrice=9000');
    expect(screen.getByRole('spinbutton', { name: 'Maximum price' })).toHaveValue(9000);
    await user.type(screen.getByRole('spinbutton', { name: 'Minimum price' }), '2500');
    expect(setParam).not.toHaveBeenCalled(); // not on every key press
    await waitFor(() => expect(setParam).toHaveBeenCalledWith('minPrice', '2500'));
    expect(setParam).toHaveBeenCalledTimes(1);

    await user.clear(screen.getByRole('spinbutton', { name: 'Maximum price' }));
    await waitFor(() => expect(setParam).toHaveBeenLastCalledWith('maxPrice', ''));
  });

  it('"Clear all filters" calls onClear', async () => {
    const { user, onClear } = setup('category=men');
    await user.click(screen.getByRole('button', { name: 'Clear all filters' }));
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it('works before the categories are loaded', () => {
    renderWithProviders(
      <FilterSidebar params={new URLSearchParams()} setParam={() => {}} onClear={() => {}} />,
    );
    expect(screen.getByRole('button', { name: 'All products' })).toBeInTheDocument();
    expect(screen.queryByText(wirelessHeadphones.name)).not.toBeInTheDocument();
  });
});
