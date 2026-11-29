/**
 * Seed co kiem soat: roles + ADMIN dau tien tu bien moi truong.
 * Chay: npm run prisma:seed (sau khi migrate).
 * KHONG hardcode mat khau trong source.
 */
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  for (const name of ['ADMIN', 'STAFF', 'CUSTOMER']) {
    await prisma.role.upsert({
      where: { name },
      update: {},
      create: { name, description: `${name} role` },
    });
  }

  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;
  const fullName = process.env.SEED_ADMIN_NAME ?? 'Administrator';
  if (!email || !password) {
    console.log('Bo qua seed ADMIN (thieu SEED_ADMIN_EMAIL/SEED_ADMIN_PASSWORD).');
    return;
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  const passwordHash = await bcrypt.hash(password, 12);
  const user =
    existing ??
    (await prisma.user.create({
      data: { fullName, email, passwordHash, status: 'ACTIVE' },
    }));

  const admin = await prisma.role.findUniqueOrThrow({ where: { name: 'ADMIN' } });
  const customer = await prisma.role.findUniqueOrThrow({ where: { name: 'CUSTOMER' } });
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: user.id, roleId: admin.id } },
    update: {},
    create: { userId: user.id, roleId: admin.id },
  });
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: user.id, roleId: customer.id } },
    update: {},
    create: { userId: user.id, roleId: customer.id },
  });
  console.log(`Seed xong: roles + admin ${email}`);
  await seedLanguages();
  await seedSettings();
}

/**
 * Setting van hanh mac dinh (idempotent, khong ghi de gia tri admin da sua).
 * timelogin = so phut duy tri login storefront (admin console giu 15 phut).
 */
async function seedSettings() {
  await prisma.setting.upsert({
    where: { key: 'timelogin' },
    update: {},
    create: { key: 'timelogin', name: 'Thời gian đăng nhập (phút)', value: '15', active: true },
  });
  await prisma.setting.upsert({
    where: { key: 'promo_enabled' },
    update: {},
    create: { key: 'promo_enabled', name: 'Bật promo (storefront)', value: 'true', active: true },
  });
  console.log('Seed xong: settings mac dinh.');
}

/**
 * Ngon ngu mac dinh + bo key mau cho TOAN BO storefront (idempotent).
 * QUY UOC: key CHINH LA text tieng Anh goc (vd 'Add to cart').
 * Nap cho MOI language hien co trong DB: 'vi' lay ban dich vi, con lai mac dinh
 * text EN (admin dich sau trong Translations). Khong ghi de value da co.
 * Cac key cu dang abstract (nav.home, ...) khong con duoc frontend su dung;
 * co the xoa thu cong qua Admin > Translations.
 */
async function seedLanguages() {
  const langs = [
    { code: 'en', name: 'English', isActive: true },
    { code: 'vi', name: 'Tiếng Việt', isActive: true },
  ];
  for (const l of langs) {
    await prisma.language.upsert({ where: { code: l.code }, update: { name: l.name }, create: l });
  }
  const strings: Record<string, { en: string; vi: string }> = {
    'E-Commerce': { en: 'E-Commerce', vi: 'E-Commerce' },
    Home: { en: 'Home', vi: 'Trang chủ' },
    Products: { en: 'Products', vi: 'Sản phẩm' },
    Categories: { en: 'Categories', vi: 'Danh mục' },
    Cart: { en: 'Cart', vi: 'Giỏ hàng' },
    'Sign in': { en: 'Sign in', vi: 'Đăng nhập' },
    Account: { en: 'Account', vi: 'Tài khoản' },
    Orders: { en: 'Orders', vi: 'Đơn hàng' },
    'Sign out': { en: 'Sign out', vi: 'Đăng xuất' },
    'No categories yet': { en: 'No categories yet', vi: 'Chưa có danh mục' },
    'Search products...': { en: 'Search products...', vi: 'Tìm kiếm sản phẩm...' },
    'Search products': { en: 'Search products', vi: 'Tìm kiếm sản phẩm' },
    'Product suggestions': { en: 'Product suggestions', vi: 'Gợi ý sản phẩm' },
    'Welcome to E-Commerce': { en: 'Welcome to E-Commerce', vi: 'Chào mừng đến với E-Commerce' },
    'Quality products — great prices every day.': {
      en: 'Quality products — great prices every day.',
      vi: 'Sản phẩm chất lượng — giá tốt mỗi ngày.',
    },
    'Shop now': { en: 'Shop now', vi: 'Mua sắm ngay' },
    'Best sellers': { en: 'Best sellers', vi: 'Sản phẩm bán chạy' },
    'Top 10 most purchased products.': { en: 'Top 10 most purchased products.', vi: 'Top 10 sản phẩm được mua nhiều nhất.' },
    "Today's deals": { en: "Today's deals", vi: 'Khuyến mãi hôm nay' },
    'Same-day-only offers on the products below.': {
      en: 'Same-day-only offers on the products below.',
      vi: 'Ưu đãi chỉ áp dụng trong ngày cho các sản phẩm bên dưới.',
    },
    'New arrivals': { en: 'New arrivals', vi: 'Hàng mới về' },
    'Top 10 recently added products.': { en: 'Top 10 recently added products.', vi: 'Top 10 sản phẩm vừa được thêm gần đây.' },
    'No featured products yet.': { en: 'No featured products yet.', vi: 'Chưa có sản phẩm nổi bật.' },
    'No new products yet.': { en: 'No new products yet.', vi: 'Chưa có sản phẩm mới.' },
    'Loading homepage...': { en: 'Loading homepage...', vi: 'Đang tải trang chủ...' },
    'Shop online — great prices, fast delivery.': {
      en: 'Shop online — great prices, fast delivery.',
      vi: 'Mua sắm trực tuyến — giá tốt, giao hàng nhanh.',
    },
    'Quick links': { en: 'Quick links', vi: 'Liên kết nhanh' },
    Contact: { en: 'Contact', vi: 'Liên hệ' },
    'Binh Thanh, Ho Chi Minh City': { en: 'Binh Thanh, Ho Chi Minh City', vi: 'Bình Thạnh, TP. Hồ Chí Minh' },
    'Store location': { en: 'Store location', vi: 'Vị trí cửa hàng' },
    'Store map in Binh Thanh': { en: 'Store map in Binh Thanh', vi: 'Bản đồ cửa hàng tại Bình Thạnh' },
    '© 2026 E-Commerce. All rights reserved.': {
      en: '© 2026 E-Commerce. All rights reserved.',
      vi: '© 2026 E-Commerce. Bảo lưu mọi quyền.',
    },
    'Add to cart': { en: 'Add to cart', vi: 'Thêm vào giỏ hàng' },
    'in stock': { en: 'in stock', vi: 'còn hàng' },
    'Out of stock': { en: 'Out of stock', vi: 'Hết hàng' },
    Close: { en: 'Close', vi: 'Đóng' },
    'View larger image of': { en: 'View larger image of', vi: 'Xem ảnh lớn của' },
    'Online shopping illustration': { en: 'Online shopping illustration', vi: 'Minh họa mua sắm trực tuyến' },
    Email: { en: 'Email', vi: 'Email' },
    'Email is required': { en: 'Email is required', vi: 'Email bắt buộc' },
    'Invalid email': { en: 'Invalid email', vi: 'Email không hợp lệ' },
    Password: { en: 'Password', vi: 'Mật khẩu' },
    'Password is required': { en: 'Password is required', vi: 'Mật khẩu bắt buộc' },
    'Minimum 6 characters': { en: 'Minimum 6 characters', vi: 'Tối thiểu 6 ký tự' },
    'Sign in failed.': { en: 'Sign in failed.', vi: 'Đăng nhập thất bại.' },
    'No account yet?': { en: 'No account yet?', vi: 'Chưa có tài khoản?' },
    'Sign up': { en: 'Sign up', vi: 'Đăng ký' },
    'Full name': { en: 'Full name', vi: 'Họ và tên' },
    'Full name is required': { en: 'Full name is required', vi: 'Vui lòng nhập họ tên' },
    'Sign up failed.': { en: 'Sign up failed.', vi: 'Đăng ký thất bại.' },
    'Already have an account?': { en: 'Already have an account?', vi: 'Đã có tài khoản?' },
    'Loading cart...': { en: 'Loading cart...', vi: 'Đang tải giỏ hàng...' },
    'Could not load the cart.': { en: 'Could not load the cart.', vi: 'Không thể tải giỏ hàng.' },
    'Your cart is empty.': { en: 'Your cart is empty.', vi: 'Giỏ hàng của bạn đang trống.' },
    'Continue shopping': { en: 'Continue shopping', vi: 'Tiếp tục mua sắm' },
    Only: { en: 'Only', vi: 'Chỉ còn' },
    'left in stock.': { en: 'left in stock.', vi: 'sản phẩm trong kho.' },
    Quantity: { en: 'Quantity', vi: 'Số lượng' },
    Delete: { en: 'Delete', vi: 'Xóa' },
    Remove: { en: 'Remove', vi: 'Xóa' },
    Total: { en: 'Total', vi: 'Tổng cộng' },
    items: { en: 'items', vi: 'sản phẩm' },
    'Clear cart': { en: 'Clear cart', vi: 'Xóa giỏ hàng' },
    Checkout: { en: 'Checkout', vi: 'Thanh toán' },
    'Preparing your order...': { en: 'Preparing your order...', vi: 'Đang chuẩn bị đơn hàng...' },
    'Order placed successfully!': { en: 'Order placed successfully!', vi: 'Đặt hàng thành công!' },
    'Thank you for shopping with us. Your order has been recorded.': {
      en: 'Thank you for shopping with us. Your order has been recorded.',
      vi: 'Cảm ơn bạn đã mua sắm. Đơn hàng của bạn đã được ghi nhận.',
    },
    'View order details': { en: 'View order details', vi: 'Xem chi tiết đơn hàng' },
    'Shipping address': { en: 'Shipping address', vi: 'Địa chỉ giao hàng' },
    'Choose a saved address': { en: 'Choose a saved address', vi: 'Chọn địa chỉ đã lưu' },
    Recipient: { en: 'Recipient', vi: 'Người nhận' },
    Phone: { en: 'Phone', vi: 'Số điện thoại' },
    Address: { en: 'Address', vi: 'Địa chỉ' },
    'Province/City': { en: 'Province/City', vi: 'Tỉnh/Thành phố' },
    District: { en: 'District', vi: 'Quận/Huyện' },
    Ward: { en: 'Ward', vi: 'Phường/Xã' },
    'Cash on delivery (COD)': { en: 'Cash on delivery (COD)', vi: 'Thanh toán khi nhận hàng (COD)' },
    'Bank transfer': { en: 'Bank transfer', vi: 'Chuyển khoản ngân hàng' },
    'Payment method': { en: 'Payment method', vi: 'Phương thức thanh toán' },
    'Placing order...': { en: 'Placing order...', vi: 'Đang đặt hàng...' },
    'Confirm order': { en: 'Confirm order', vi: 'Xác nhận đặt hàng' },
    Summary: { en: 'Summary', vi: 'Tóm tắt' },
    'Shipping fee is calculated at confirmation (currently free).': {
      en: 'Shipping fee is calculated at confirmation (currently free).',
      vi: 'Phí vận chuyển được tính khi xác nhận (hiện đang miễn phí).',
    },
    'Failed to place the order.': { en: 'Failed to place the order.', vi: 'Đặt hàng thất bại.' },
    'Failed to save the address.': { en: 'Failed to save the address.', vi: 'Lưu địa chỉ thất bại.' },
    Search: { en: 'Search', vi: 'Tìm kiếm' },
    'Product name...': { en: 'Product name...', vi: 'Tên sản phẩm...' },
    Category: { en: 'Category', vi: 'Danh mục' },
    All: { en: 'All', vi: 'Tất cả' },
    'Min price': { en: 'Min price', vi: 'Giá tối thiểu' },
    'Max price': { en: 'Max price', vi: 'Giá tối đa' },
    'Sort by': { en: 'Sort by', vi: 'Sắp xếp theo' },
    Newest: { en: 'Newest', vi: 'Mới nhất' },
    'Best selling': { en: 'Best selling', vi: 'Bán chạy' },
    'Price: low to high': { en: 'Price: low to high', vi: 'Giá: thấp đến cao' },
    'Price: high to low': { en: 'Price: high to low', vi: 'Giá: cao đến thấp' },
    Filter: { en: 'Filter', vi: 'Lọc' },
    'Clear filters': { en: 'Clear filters', vi: 'Xóa bộ lọc' },
    products: { en: 'products', vi: 'sản phẩm' },
    'Loading products...': { en: 'Loading products...', vi: 'Đang tải sản phẩm...' },
    'Could not load products.': { en: 'Could not load products.', vi: 'Không thể tải sản phẩm.' },
    'No matching products found.': { en: 'No matching products found.', vi: 'Không tìm thấy sản phẩm phù hợp.' },
    'Loading product...': { en: 'Loading product...', vi: 'Đang tải sản phẩm...' },
    'Product not found.': { en: 'Product not found.', vi: 'Không tìm thấy sản phẩm.' },
    'Back to list': { en: 'Back to list', vi: 'Về danh sách' },
    'Product details': { en: 'Product details', vi: 'Chi tiết sản phẩm' },
    'Order details': { en: 'Order details', vi: 'Chi tiết đơn hàng' },
    Breadcrumb: { en: 'Breadcrumb', vi: 'Điều hướng' },
    'SKU:': { en: 'SKU:', vi: 'SKU:' },
    'Category:': { en: 'Category:', vi: 'Danh mục:' },
    'almost gone!': { en: 'almost gone!', vi: 'sắp hết hàng!' },
    'Loading orders...': { en: 'Loading orders...', vi: 'Đang tải đơn hàng...' },
    'My orders': { en: 'My orders', vi: 'Đơn hàng của tôi' },
    Status: { en: 'Status', vi: 'Trạng thái' },
    'Clear filter': { en: 'Clear filter', vi: 'Xóa lọc' },
    orders: { en: 'orders', vi: 'đơn hàng' },
    'You have no orders yet.': { en: 'You have no orders yet.', vi: 'Bạn chưa có đơn hàng nào.' },
    'Pending confirmation': { en: 'Pending confirmation', vi: 'Chờ xác nhận' },
    Confirmed: { en: 'Confirmed', vi: 'Đã xác nhận' },
    Shipping: { en: 'Shipping', vi: 'Đang giao' },
    Completed: { en: 'Completed', vi: 'Hoàn thành' },
    Cancelled: { en: 'Cancelled', vi: 'Đã hủy' },
    View: { en: 'View', vi: 'Xem' },
    'View order': { en: 'View order', vi: 'Xem đơn hàng' },
    'Loading order...': { en: 'Loading order...', vi: 'Đang tải đơn hàng...' },
    'Order not found.': { en: 'Order not found.', vi: 'Không tìm thấy đơn hàng.' },
    Order: { en: 'Order', vi: 'Đơn hàng' },
    'Cancel order': { en: 'Cancel order', vi: 'Hủy đơn hàng' },
    'Are you sure you want to cancel this order? Stock will be restored.': {
      en: 'Are you sure you want to cancel this order? Stock will be restored.',
      vi: 'Bạn có chắc muốn hủy đơn hàng này? Tồn kho sẽ được hoàn lại.',
    },
    Confirm: { en: 'Confirm', vi: 'Xác nhận' },
    'Order cancelled.': { en: 'Order cancelled.', vi: 'Đã hủy đơn hàng.' },
    'Failed to cancel the order.': { en: 'Failed to cancel the order.', vi: 'Hủy đơn hàng thất bại.' },
    'Shipping fee': { en: 'Shipping fee', vi: 'Phí vận chuyển' },
    Payment: { en: 'Payment', vi: 'Thanh toán' },
    'Back to home': { en: 'Back to home', vi: 'Về trang chủ' },
    'The page you are looking for does not exist.': {
      en: 'The page you are looking for does not exist.',
      vi: 'Trang bạn tìm không tồn tại.',
    },
    'Personal info': { en: 'Personal info', vi: 'Thông tin cá nhân' },
    Update: { en: 'Update', vi: 'Cập nhật' },
    'Profile updated.': { en: 'Profile updated.', vi: 'Đã cập nhật hồ sơ.' },
    'Update failed.': { en: 'Update failed.', vi: 'Cập nhật thất bại.' },
    'Change password': { en: 'Change password', vi: 'Đổi mật khẩu' },
    'Old password': { en: 'Old password', vi: 'Mật khẩu cũ' },
    'New password': { en: 'New password', vi: 'Mật khẩu mới' },
    'Changing your password will sign you out on all devices.': {
      en: 'Changing your password will sign you out on all devices.',
      vi: 'Đổi mật khẩu sẽ đăng xuất bạn khỏi mọi thiết bị.',
    },
    'Password changed. Please sign in again.': {
      en: 'Password changed. Please sign in again.',
      vi: 'Đã đổi mật khẩu. Vui lòng đăng nhập lại.',
    },
    'Failed to change password.': { en: 'Failed to change password.', vi: 'Đổi mật khẩu thất bại.' },
    'Address book': { en: 'Address book', vi: 'Sổ địa chỉ' },
    Default: { en: 'Default', vi: 'Mặc định' },
    'No addresses yet.': { en: 'No addresses yet.', vi: 'Chưa có địa chỉ nào.' },
    'Add address': { en: 'Add address', vi: 'Thêm địa chỉ' },
    'Failed to add address.': { en: 'Failed to add address.', vi: 'Thêm địa chỉ thất bại.' },
    'Failed to delete address.': { en: 'Failed to delete address.', vi: 'Xóa địa chỉ thất bại.' },
    'Your session has expired. Please sign in again.': {
      en: 'Your session has expired. Please sign in again.',
      vi: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
    },
    Cancel: { en: 'Cancel', vi: 'Hủy' },
    'No data yet.': { en: 'No data yet.', vi: 'Chưa có dữ liệu.' },
    'Items per page:': { en: 'Items per page:', vi: 'Số mục mỗi trang:' },
    'Next page': { en: 'Next page', vi: 'Trang sau' },
    'Previous page': { en: 'Previous page', vi: 'Trang trước' },
    'First page': { en: 'First page', vi: 'Trang đầu' },
    'Last page': { en: 'Last page', vi: 'Trang cuối' },
    of: { en: 'of', vi: 'của' },
  };
  // Nap key cho MOI language hien co trong DB (khong chi en/vi):
  // language 'vi' lay ban dich vi, cac language khac mac dinh lay text EN
  // (admin dich sau trong Translations). Khong ghi de value da co (update: {}).
  const languages = await prisma.language.findMany();
  for (const lang of languages) {
    for (const [key, v] of Object.entries(strings)) {
      await prisma.translation.upsert({
        where: { key_languageId: { key, languageId: lang.id } },
        update: {},
        create: { key, languageId: lang.id, value: lang.code === 'vi' ? v.vi : v.en },
      });
    }
  }
  console.log(`Seed xong: languages en/vi + ${Object.keys(strings).length} translation keys x ${languages.length} languages.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => void prisma.$disconnect());
