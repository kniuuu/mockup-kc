/* Enterprise Knowledge Platform · P1 prototype data (mock). */
window.P1 = window.P1 || {};
P1.DOMAINS = ['Sản phẩm thẻ', 'Tín dụng', 'Quy định & Tuân thủ', 'Vận hành', 'Kiến trúc CNTT', 'Nhân sự'];
/* KB status in P1: one live graph, so status describes the KB, not a graph layer. */
P1.STATUS = {
  active:     { label: 'Hoạt động',       chip: 'chip-success' },
  processing: { label: 'Đang xử lý',      chip: 'chip-info' },
  error:      { label: 'Có lỗi xử lý',    chip: 'chip-error' },
  empty:      { label: 'Chưa có tài liệu', chip: 'chip-neutral' }
};
P1.KBS = [
  { id: 'the-tin-dung', name: 'Thẻ tín dụng cá nhân', desc: 'Sản phẩm, biểu phí, điều kiện phát hành thẻ tín dụng KHCN', domain: 'Sản phẩm thẻ', docs: 128, ents: 2431, rels: 5872, status: 'active', updated: '2026-11-30T06:12:00Z', owner: 'Nguyễn Lan' },
  { id: 'cho-vay-khcn', name: 'Cho vay khách hàng cá nhân', desc: 'Quy trình, sản phẩm vay tiêu dùng và thế chấp', domain: 'Tín dụng', docs: 214, ents: 3980, rels: 9120, status: 'processing', updated: '2026-11-30T07:20:00Z', owner: 'Trần Minh' },
  { id: 'aml-kyc', name: 'Phòng chống rửa tiền (AML/KYC)', desc: 'Quy định NHNN, chính sách nội bộ về AML, KYC', domain: 'Quy định & Tuân thủ', docs: 76, ents: 1204, rels: 2650, status: 'active', updated: '2026-11-28T09:40:00Z', owner: 'Lê Hà' },
  { id: 'van-ban-nhnn', name: 'Văn bản pháp quy NHNN', desc: 'Thông tư, quyết định NHNN áp dụng cho MSB', domain: 'Quy định & Tuân thủ', docs: 342, ents: 5610, rels: 14230, status: 'error', updated: '2026-11-29T15:05:00Z', owner: 'Lê Hà' },
  { id: 'van-hanh-the', name: 'Vận hành thẻ', desc: 'Quy trình xử lý giao dịch, tra soát, khiếu nại thẻ', domain: 'Vận hành', docs: 58, ents: 870, rels: 1930, status: 'active', updated: '2026-11-25T03:30:00Z', owner: 'Phạm Quân' },
  { id: 'kien-truc-ht', name: 'Kiến trúc hệ thống lõi', desc: 'Tài liệu kiến trúc Core Banking, tích hợp và API', domain: 'Kiến trúc CNTT', docs: 41, ents: 690, rels: 1544, status: 'processing', updated: '2026-11-30T05:55:00Z', owner: 'Đỗ Khoa' },
  { id: 'chinh-sach-ns', name: 'Chính sách nhân sự', desc: 'Nội quy, chế độ phúc lợi, quy trình tuyển dụng', domain: 'Nhân sự', docs: 33, ents: 402, rels: 760, status: 'active', updated: '2026-11-20T08:00:00Z', owner: 'Vũ Thảo' },
  { id: 'bao-hiem-bancas', name: 'Bancassurance', desc: 'Sản phẩm bảo hiểm phân phối qua ngân hàng', domain: 'Sản phẩm thẻ', docs: 0, ents: 0, rels: 0, status: 'empty', updated: '2026-11-29T10:10:00Z', owner: 'Nguyễn Lan' },
  { id: 'tai-tro-tm', name: 'Tài trợ thương mại', desc: 'L/C, bảo lãnh, nhờ thu cho KHDN', domain: 'Tín dụng', docs: 97, ents: 1530, rels: 3402, status: 'active', updated: '2026-11-18T02:45:00Z', owner: 'Trần Minh' },
  { id: 'quy-trinh-mo-tk', name: 'Mở tài khoản & eKYC', desc: 'Quy trình mở tài khoản tại quầy và trên app', domain: 'Vận hành', docs: 22, ents: 315, rels: 640, status: 'error', updated: '2026-11-27T11:20:00Z', owner: 'Phạm Quân' },
  { id: 'bao-mat-tt', name: 'An toàn thông tin', desc: 'Chính sách bảo mật, phân loại dữ liệu, ứng phó sự cố', domain: 'Kiến trúc CNTT', docs: 64, ents: 980, rels: 2105, status: 'active', updated: '2026-11-15T07:00:00Z', owner: 'Đỗ Khoa' },
  { id: 'dao-tao-noi-bo', name: 'Đào tạo nội bộ', desc: 'Giáo trình, bài kiểm tra cho nhân viên mới', domain: 'Nhân sự', docs: 0, ents: 0, rels: 0, status: 'empty', updated: '2026-11-30T01:00:00Z', owner: 'Vũ Thảo' }
];
P1.kb = function (id) { return P1.KBS.filter(function (k) { return k.id === id; })[0] || P1.KBS[0]; };
