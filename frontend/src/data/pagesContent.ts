import { CustomerTab } from '../types';

export type EcosystemNodeId = 'business' | 'ambassador' | 'customer';

export interface EcosystemNodeContent {
  id: EcosystemNodeId;
  shortLabel: string;
  title: string;
  roleTag: string;
  summary: string;
  commitments: string[];
  ctaLabel: string;
  targetTab: CustomerTab;
}

export const B2A2C_NODES: EcosystemNodeContent[] = [
  {
    id: 'business',
    shortLabel: 'Business',
    title: 'Xưởng Sen & Trung tâm Vận hành',
    roleTag: 'Nguồn cung chuẩn hóa',
    summary:
      'Trực tiếp tuyển chọn vùng nguyên liệu sen, kiểm soát chất lượng đóng gói xanh, cập nhật tồn kho theo thời gian thực và gia công set quà theo yêu cầu.',
    commitments: [
      'Minh bạch nguồn gốc nguyên liệu sen theo từng dòng sản phẩm',
      'Kiểm soát tồn kho và trạng thái đơn hàng xuyên suốt',
      'Thiết kế, báo giá và khắc biểu trưng riêng cho đơn vị đặt quà',
    ],
    ctaLabel: 'Xem bộ sưu tập sản phẩm',
    targetTab: 'products',
  },
  {
    id: 'ambassador',
    shortLabel: 'Ambassador',
    title: 'Mạng lưới Đại sứ Thương hiệu',
    roleTag: 'Cầu nối cộng đồng',
    summary:
      'Các đại sứ am hiểu lối sống xanh xây dựng góc tuyển chọn riêng, chia sẻ trải nghiệm thực tế và mang ưu đãi đối tác trực tiếp tới khách hàng.',
    commitments: [
      'Mỗi đại sứ sở hữu mã riêng kèm ưu đãi đối tác khi mua sắm',
      'Góc tuyển chọn sản phẩm được cá nhân hóa theo thế mạnh từng đại sứ',
      'Đối soát doanh số và hoa hồng rõ ràng theo từng đơn hàng hoàn tất',
    ],
    ctaLabel: 'Khám phá Góc Đại sứ',
    targetTab: 'ambassadors',
  },
  {
    id: 'customer',
    shortLabel: 'Customer',
    title: 'Khách hàng & Tổ chức Đặt quà',
    roleTag: 'Trải nghiệm trọn vẹn',
    summary:
      'Người tiêu dùng và doanh nghiệp tiếp cận sản phẩm sen thuần khiết với mức giá minh bạch, linh hoạt áp dụng ưu đãi đại sứ hoặc mã sự kiện.',
    commitments: [
      'Mua sắm trực tiếp hoặc qua đại sứ tin cậy để hưởng ưu đãi đối tác',
      'Tra cứu tiến độ xử lý đơn hàng nhanh chóng bằng số điện thoại',
      'Đặt thiết kế set quà sự kiện, hội nghị với ngân sách chủ động',
    ],
    ctaLabel: 'Đặt Set Quà thiết kế riêng',
    targetTab: 'gift-service',
  },
];

export interface EcosystemBentoPillar {
  index: string;
  eyebrow: string;
  title: string;
  description: string;
  ctaLabel: string;
  targetTab: CustomerTab;
  theme: 'amber' | 'rose' | 'emerald';
  elevated?: boolean;
}

export const ECOSYSTEM_BENTO_PILLARS: EcosystemBentoPillar[] = [
  {
    index: '01',
    eyebrow: 'Lan tỏa cộng đồng',
    title: 'Mạng Lưới Đại Sứ Xanh & Góc Tuyển Chọn',
    description:
      'Kết nối trực tiếp với các đại sứ đồng hành để xem sản phẩm khuyên dùng và nhận ưu đãi đối tác ngay trong giỏ hàng.',
    ctaLabel: 'Mở Góc Đại sứ',
    targetTab: 'ambassadors',
    theme: 'amber',
  },
  {
    index: '02',
    eyebrow: 'Thương mại thuần khiết',
    title: 'Cửa Hàng Sen, Ưu Đãi & Giỏ Hàng Thông Minh',
    description:
      'Khám phá toàn bộ sản phẩm trà sen, hương trị liệu và quà tặng với tồn kho cập nhật trực tiếp cùng voucher áp dụng tức thì.',
    ctaLabel: 'Xem trang Sản phẩm',
    targetTab: 'products',
    theme: 'rose',
    elevated: true,
  },
  {
    index: '03',
    eyebrow: 'Giải pháp sự kiện',
    title: 'Dịch Vụ Set Quà Sen Thiết Kế Theo Yêu Cầu',
    description:
      'Gửi yêu cầu số lượng, ngân sách và nội dung khắc riêng cho hội thảo, câu lạc bộ hoặc quà tri ân doanh nghiệp.',
    ctaLabel: 'Gửi yêu cầu Set Quà',
    targetTab: 'gift-service',
    theme: 'emerald',
  },
];

export interface ValueChainStep {
  step: string;
  title: string;
  summary: string;
  standard: string;
  detailPoints: string[];
}

export const VALUE_CHAIN_STEPS: ValueChainStep[] = [
  {
    step: '01',
    title: 'Tuyển chọn vùng Sen',
    summary: 'Thu hái đúng mùa vụ tại các vùng trồng sen truyền thống giàu phù sa.',
    standard: 'Nguyên liệu sạch, phân loại kỹ từng búp trà và cánh sen',
    detailPoints: [
      'Ưu tiên nguyên liệu thu hái thủ công vào sáng sớm để giữ hương tự nhiên.',
      'Loại bỏ tạp chất và kiểm tra độ ẩm trước khi đưa vào công đoạn ủ hương.',
    ],
  },
  {
    step: '02',
    title: 'Chế tác & Đóng gói xanh',
    summary: 'Kết hợp kỹ thuật truyền thống với bao bì giấy mỹ thuật thân thiện môi trường.',
    standard: 'Bao bì hạn chế nhựa dùng một lần, tối ưu bảo quản hương',
    detailPoints: [
      'Mỗi dòng trà và tinh dầu đều có quy cách niêm phong giữ mùi riêng.',
      'Set quà hỗ trợ khắc dấu ấn nhận diện cho tổ chức đặt hàng.',
    ],
  },
  {
    step: '03',
    title: 'Lan tỏa qua Đại sứ',
    summary: 'Đại sứ trải nghiệm thực tế, chia sẻ góc nhìn trung thực và tuyển chọn sản phẩm phù hợp.',
    standard: 'Mã giới thiệu gắn ưu đãi đối tác minh bạch cho người mua',
    detailPoints: [
      'Khách hàng chọn đại sứ đồng hành sẽ thấy bộ sưu tập khuyên dùng riêng.',
      'Ưu đãi đối tác tự động đồng bộ khi thanh toán giỏ hàng hoặc đặt set quà.',
    ],
  },
  {
    step: '04',
    title: 'Giao nhận & Hậu mãi',
    summary: 'Theo dõi trạng thái đơn hàng rõ ràng từ lúc xác nhận đến khi hoàn tất bàn giao.',
    standard: 'Tra cứu nhanh chóng, hoàn kho tự động nếu đơn hủy đúng điều kiện',
    detailPoints: [
      'Hỗ trợ kiểm tra hành trình đơn hàng theo số điện thoại đặt mua.',
      'Cập nhật minh bạch cho cả khách lẻ lẫn đơn vị đặt set quà số lượng lớn.',
    ],
  },
];
