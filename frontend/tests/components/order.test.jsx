/**
 * Component tests for components/order/OrderParts.jsx and the StatusBadge.
 * They render one component at a time with renderWithProviders (OrderItems needs a router).
 */
import { render, screen, within } from '@testing-library/react';
import { renderWithProviders } from '../helpers/renderWithProviders';
import {
  AddressBlock,
  OrderItems,
  OrderTimeline,
  OrderTotals,
} from '../../src/components/order/OrderParts';
import { StatusBadge } from '../../src/components/common/Badge';
import { addresses, makeOrder } from '../msw/fixtures/orders';

describe('OrderTimeline', () => {
  const history = [
    {
      status: 'pending',
      note: 'Order placed',
      changedBy: { name: 'Ali Khan', role: 'customer' },
      at: '2026-11-10T09:00:00.000Z',
    },
    {
      status: 'confirmed',
      changedBy: { name: 'Store Admin', role: 'admin' },
      at: '2026-11-11T12:30:00.000Z',
    },
    { status: 'shipped', at: '2026-11-12T08:00:00.000Z' }, // changedBy null = the system
  ];

  it('lists every status in order and marks the newest as current', () => {
    render(<OrderTimeline statusHistory={history} />);
    const items = within(screen.getByRole('list', { name: 'Order timeline' })).getAllByRole(
      'listitem',
    );
    expect(items.map((li) => li.querySelector('p').textContent)).toEqual([
      'pending',
      'confirmed',
      'shipped',
    ]);
    expect(items[0]).toHaveTextContent('· by Ali Khan');
    expect(items[0]).toHaveTextContent('Order placed');
    expect(items[1]).toHaveTextContent('· by store');
    expect(items[2]).not.toHaveTextContent('by');
    expect(items[2]).toHaveAttribute('aria-current', 'step');
    expect(items[0]).not.toHaveAttribute('aria-current');
    expect(items[2].querySelector('svg')).toHaveClass('text-success');
  });

  it('shows a cancelled order in red', () => {
    render(
      <OrderTimeline
        statusHistory={[history[0], { status: 'cancelled', at: '2026-11-12T08:00:00.000Z' }]}
      />,
    );
    const items = screen.getAllByRole('listitem');
    expect(items[1].querySelector('svg')).toHaveClass('text-danger');
  });

  it('renders an empty list without history', () => {
    render(<OrderTimeline />);
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
  });
});

describe('OrderItems', () => {
  it('shows each snapshot item with a link, unit price and line total', () => {
    renderWithProviders(<OrderItems items={makeOrder(1).items} />);
    expect(screen.getByRole('link', { name: 'Cotton Kurta' })).toHaveAttribute(
      'href',
      '/product/cotton-kurta',
    );
    expect(screen.getByText('Rs 1,500 × 2')).toBeInTheDocument();
    expect(screen.getByText('Rs 3,000')).toBeInTheDocument();
    // Cloudinary images get a smaller thumbnail URL
    expect(screen.getByRole('presentation')).toHaveAttribute(
      'src',
      expect.stringContaining('/upload/w_120,h_120,c_fill'),
    );
  });
});

describe('OrderTotals', () => {
  it('shows the discount row with the coupon and paid shipping', () => {
    render(
      <OrderTotals
        itemsPrice={4500}
        discountPrice={450}
        shippingPrice={200}
        totalPrice={4250}
        couponCode="WELCOME10"
      />,
    );
    expect(screen.getByText('Discount (WELCOME10)')).toBeInTheDocument();
    expect(screen.getByText('- Rs 450')).toBeInTheDocument();
    expect(screen.getByText('Rs 200')).toBeInTheDocument();
    expect(screen.getByText('Rs 4,250')).toBeInTheDocument();
  });

  it('hides the discount row without a discount and says "Free" for 0 shipping', () => {
    render(<OrderTotals itemsPrice={6000} shippingPrice={0} totalPrice={6000} />);
    expect(screen.queryByText(/Discount/)).not.toBeInTheDocument();
    expect(screen.getByText('Free')).toBeInTheDocument();
  });

  it('labels a discount without a coupon code simply "Discount"', () => {
    render(<OrderTotals itemsPrice={100} discountPrice={10} shippingPrice={0} totalPrice={90} />);
    expect(screen.getByText('Discount')).toBeInTheDocument();
  });
});

describe('AddressBlock', () => {
  it('prints the address (with the optional second line)', () => {
    render(<AddressBlock address={addresses[1]} />);
    expect(screen.getByText('Ali Khan')).toBeInTheDocument();
    expect(screen.getByText(/Office 5, Blue Area, Floor 3/)).toBeInTheDocument();
    expect(screen.getByText(/Islamabad, Islamabad 44000/)).toBeInTheDocument();
  });

  it('renders nothing without an address', () => {
    const { container } = render(<AddressBlock address={null} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('StatusBadge', () => {
  it.each([
    ['pending', 'bg-amber-100'],
    ['shipped', 'bg-blue-100'],
    ['delivered', 'bg-green-100'],
    ['cancelled', 'bg-red-100'],
    ['something-new', 'bg-gray-100'],
  ])('%s gets its colour', (status, cls) => {
    render(<StatusBadge status={status} />);
    expect(screen.getByText(status)).toHaveClass(cls);
  });
});
