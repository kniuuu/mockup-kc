/* System administration · demo users (fixtures). Names and e-mails come from ECP_KB.PEOPLE; KB roles Owner / Steward come
   from each KB's owners / stewards in kb-data.js, Consumer access from CONSUMERS below. A user directory (SSO / HR) and the
   access API replace all of this. Kept in this browser as ecp-users-v1 (reset with ?mock=reset). */
(function () {
  var P = window.ECP_KB;
  var INFO = {
    nl: ['Khối Dữ liệu & Phân tích', 'Trưởng nhóm Quản trị tri thức', 'MSB-04821', 'vd', 'active', '2026-12-01T08:02', '2025-03-10'],
    vd: ['Khối Công nghệ', 'Giám đốc Nền tảng dữ liệu', 'MSB-01177', null, 'active', '2026-12-01T07:45', '2024-11-02'],
    dh: ['Khối Khách hàng doanh nghiệp', 'Chuyên viên chính sách tín dụng', 'MSB-05530', 'nl', 'active', '2026-11-30T16:20', '2025-05-21'],
    pm: ['Khối Khách hàng cá nhân', 'Quản lý sản phẩm tiền gửi', 'MSB-03312', 'vd', 'active', '2026-11-29T10:11', '2025-01-15'],
    hv: ['Khối Khách hàng cá nhân', 'Chuyên viên sản phẩm thẻ', 'MSB-06102', 'pm', 'active', '2026-11-30T09:40', '2025-06-03'],
    bt: ['Khối Vận hành', 'Chuyên viên vận hành Core Banking', 'MSB-02287', 'vd', 'locked', '2026-10-18T14:05', '2024-12-12'],
    th: ['Khối Dữ liệu & Phân tích', 'Chuyên viên quản trị tri thức', 'MSB-05981', 'nl', 'active', '2026-12-01T07:58', '2025-04-08'],
    pl: ['Khối Công nghệ', 'Kỹ sư dữ liệu', 'MSB-06655', 'vd', 'active', '2026-11-28T17:30', '2025-08-19'],
    tm: ['Khối Quản trị rủi ro', 'Chuyên viên tuân thủ', 'MSB-04410', 'dk', 'active', '2026-11-27T11:02', '2025-02-27'],
    la: ['Khối Khách hàng cá nhân', 'Chuyên viên sản phẩm', 'MSB-06890', 'pm', 'active', '2026-11-30T15:48', '2025-09-01'],
    dk: ['Khối Quản trị rủi ro', 'Trưởng phòng Tuân thủ', 'MSB-01954', null, 'active', '2026-11-30T08:15', '2024-10-20'],
    nq: ['Khối Nhân sự', 'Chuyên viên nhân sự', 'MSB-07012', 'nh', 'invited', null, '2026-11-29'],
    nh: ['Khối Nhân sự', 'Trưởng phòng Chính sách nhân sự', 'MSB-02033', null, 'active', '2026-11-25T13:44', '2024-12-01'],
    tt: ['Khối Ngân hàng số', 'Product Owner MSB mBank', 'MSB-05211', 'vd', 'disabled', '2026-08-12T09:00', '2025-03-30']
  };
  var ADMINS = ['vd', 'pl'];
  var CONSUMERS = { nl: ['card', 'kyc-aml'], dh: ['unsecured-digital', 'kyc-aml'], hv: ['deposit-khcn'], la: ['card', 'faq-digital'], tm: ['credit-corp', 'unsecured-digital'], bt: ['faq-digital'], nq: ['hr'], tt: ['faq-digital'] };
  var PHONE = { nl: '0904 112 821', vd: '0913 220 177', th: '0988 645 981' };

  function build() {
    var kbs = P.all(), out = [];
    Object.keys(P.PEOPLE).forEach(function (id) {
      var i = INFO[id] || ['', '', '', null, 'active', null, '2025-01-01'], kr = [];
      kbs.forEach(function (k) {
        if ((k.owners || []).indexOf(id) !== -1) kr.push({ kb: k.id, role: 'owner', by: 'Vũ Đức', at: '2025-06-01' });
        else if ((k.stewards || []).indexOf(id) !== -1) kr.push({ kb: k.id, role: 'steward', by: 'Nguyễn Lan', at: '2025-07-12' });
        else if ((CONSUMERS[id] || []).indexOf(k.id) !== -1) kr.push({ kb: k.id, role: 'consumer', by: 'Vũ Đức', at: '2025-09-05' });
      });
      out.push({ id: id, name: P.PEOPLE[id][0], email: P.PEOPLE[id][1], dept: i[0], title: i[1], emp: i[2], mgr: i[3], status: i[4], last: i[5], created: i[6],
        sys: ADMINS.indexOf(id) !== -1 ? 'admin' : 'user', pii: ['vd', 'nl', 'tm', 'dk'].indexOf(id) !== -1, phone: PHONE[id] || '', kbRoles: kr });
    });
    return out;
  }
  /* audit trail per user (mock) */
  var ACTIVITY = [
    ['2026-12-01T11:20', 'Publish phiên bản v2.4 của "Quy định cấp tín dụng kênh số"', 'kb-document.html?kb=unsecured-digital&doc=d1&tab=history'],
    ['2026-12-01T08:02', 'Đăng nhập qua SSO MSB · Chrome · 10.21.4.18', ''],
    ['2026-11-30T16:41', 'Chạy lại câu Q-001 của bộ "Quy định tín dụng kênh số"', 'quality-eval-lab.html?run=RUN-018'],
    ['2026-11-30T15:52', 'Lưu bộ câu hỏi "Quy định tín dụng kênh số" v2', 'quality-eval-lab.html?set=ES-01'],
    ['2026-11-30T09:12', 'Ủy quyền "Duyệt thay đổi" cho Hoàng Vy', 'settings.html?s=users'],
    ['2026-11-29T14:30', 'Sửa metadata 3 tài liệu của KB "Sản phẩm thẻ tín dụng"', 'kb-workspace.html?kb=card']
  ];
  window.ECP_ADMIN_DATA = { build: build, ACTIVITY: ACTIVITY };
})();
