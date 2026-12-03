/* ECP mockups: Knowledge Base mock data + the shared KB pieces used by Knowledge Base (Grid + List), Create / Edit KB,
 * KB detail and Document detail.
 * - Data: people, approval-permission types (the ones the Create KB "Owners & permissions" step configures), KBs, documents.
 * - Prototype state: edits, deactivation and delegations are kept in this browser only (localStorage ecp-kb-mock);
 *   nothing is sent to a server. ?mock=reset clears it.
 * - Rendering: status tags (Suggest / Pending / Error / Unverified / Processing, only when the count > 0, count in the tooltip),
 *   KB status Active / Inactive (the only two KB states; the tags above are work items, not states),
 *   taxonomy tags via ECP_TAXONOMY.tagHtml, KB card (grid) and row (list).
 * - Access: current user per mock role (owner = Nguyễn Lan, steward = Trần Hải, admin = System Admin). */
(function () {
  var I = window.ECP_I18N || null;
  var T = (I && I.tr) || function (k, v, a) { return String(v).replace(/\{(\w+)\}/g, function (m, x) { return a && a[x] !== undefined ? a[x] : m; }); };
  var TAXO = window.ECP_TAXONOMY;
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function attrArgs(o) { return esc(JSON.stringify(o)); }

  // ---------- data (sample content stays Vietnamese) ----------
  var PEOPLE = {
    nl: ['Nguyễn Lan', 'lan.nguyen@msb.com.vn'], vd: ['Vũ Đức', 'duc.vu@msb.com.vn'], dh: ['Đặng Hà', 'ha.dang@msb.com.vn'],
    pm: ['Phạm Minh', 'minh.pham@msb.com.vn'], hv: ['Hoàng Vy', 'vy.hoang@msb.com.vn'], bt: ['Bùi Thu', 'thu.bui@msb.com.vn'],
    th: ['Trần Hải', 'hai.tran@msb.com.vn'], pl: ['Phan Linh', 'linh.phan@msb.com.vn'], tm: ['Tạ Mai', 'mai.ta@msb.com.vn'],
    la: ['Lê Anh', 'anh.le@msb.com.vn'], dk: ['Đỗ Khoa', 'khoa.do@msb.com.vn'], nq: ['Ngô Quân', 'quan.ngo@msb.com.vn'],
    nh: ['Nguyễn Thị Hà', 'ha.nguyen@msb.com.vn'], tt: ['Trần Minh Tuấn', 'tuan.tran@msb.com.vn']
  };
  function initials(name) { var w = name.split(/\s+/); return (w[0][0] + w[w.length - 1][0]).toUpperCase(); }
  // Approval permissions the Owner holds; the System Admin's delegation policy (kb.approval) says which of them the Owner may delegate.
  var PERMS = [
    { id: 'evolution', key: 'kbc.approveEvolution', vi: 'Duyệt evolution' },
    { id: 'changes', key: 'kbc.approveChanges', vi: 'Duyệt thay đổi' },
    { id: 'agent', key: 'kbc.approveChangesFromAgent', vi: 'Duyệt thay đổi từ Agent' }
  ];
  var STATUS = [
    { id: 'suggest', chip: 'chip-info', vi: 'Đề xuất', tip: ['{n} đề xuất cập nhật schema', '1 đề xuất cập nhật schema'] },
    { id: 'pending', chip: 'chip-warning', vi: 'Chờ duyệt', tip: ['{n} thay đổi chờ duyệt', '1 thay đổi chờ duyệt'] },
    { id: 'error', chip: 'chip-error', vi: 'Lỗi', tip: ['{n} văn bản lỗi xử lý', '1 văn bản lỗi xử lý'] },
    // AI-made taxonomy / ontology values of the KB not verified yet (approved in Changes & Approval; open them in Taxonomy / Ontology)
    { id: 'unverified', chip: 'chip-neutral ecp-st-outline', vi: 'Unverified', tip: ['{n} giá trị taxonomy/ontology chưa xác minh', '1 giá trị taxonomy/ontology chưa xác minh'] },
    { id: 'processing', chip: 'chip-neutral', vi: 'Đang xử lý', tip: ['{n} văn bản đang xử lý', '1 văn bản đang xử lý'] }
  ];
  // approval: delegable approval permissions, the System Admin's policy for the KB (no screen edits it in this mockup);
  // stewardAgent: Admin let every Steward approve Agent changes at creation (an independent grant, untouched by delegation).
  // delegations: one record per Steward; a revoked record is kept (revoked, revokedAt, revokedBy) as history.
  // srcs: Source Paths (one KB has several paths; one path may belong to several KBs, see the shared s3://ecp-landing/tuan-thu/chung/).
  // pii: PII restriction of the KB: false = off, [] = on for every type, [types] = on for those types (PII_TYPES).
  // pkgs: requested Knowledge Package types (Create / Edit KB step 4); both default in get().
  // verifyTracked: lifecycle flag set when the KB is created with verification tracking (new KBs only). Its AI-made taxonomy and
  // ontology objects start Unverified and turn Verified only through Changes & Approval (ECP_CR.verification). Existing KBs have none.
  var KBS = [
    // retail demo KBs (documents in demo-msb-data.js), with 'card' right after them
    { id: 'deposit-khcn', name: 'Sản phẩm tiền gửi KHCN', desc: 'Biểu lãi suất, cẩm nang sản phẩm tiết kiệm, biểu phí và quy định mở tài khoản thanh toán cho khách hàng cá nhân.',
      srcs: ['s3://ecp-landing/nhbl/tien-gui/'], ver: 'v1.2', owners: ['pm'], stewards: [],
      tags: [['DEPOSIT_PRODUCT', 'Tiết kiệm có kỳ hạn'], ['DEPOSIT_PRODUCT', 'Tiền gửi thanh toán'], ['CUST_SEG', 'KH Cá nhân']],
      counts: {}, updated: '2026-10-15T12:10', approval: ['changes', 'agent'], stewardAgent: true, delegations: [] },
    { id: 'unsecured-digital', name: 'Tín dụng không TSBĐ kênh số', desc: 'Quy định Gói giải pháp tín dụng không tài sản bảo đảm trên kênh số cho KHCN và các quyết định sửa đổi, bổ sung.',
      srcs: ['s3://ecp-landing/kcds/tin-chap/'], ver: 'v1.1', owners: ['nl'], stewards: [],
      tags: [['LOAN_TYPE', 'Vay tiêu dùng tín chấp'], ['CUST_SEG', 'KH Cá nhân'], ['DOC_TYPE', 'Quy định']],
      meta: [['Phòng ban', 'Khối Khách hàng cá nhân'], ['Nghiệp vụ', 'Cấp tín dụng'], ['Sản phẩm', 'Vay tiêu dùng tín chấp']],
      counts: { suggest: 1 }, updated: '2026-10-15T13:50', approval: ['changes', 'agent'], stewardAgent: false, delegations: [] },
    { id: 'card', name: 'Sản phẩm thẻ tín dụng', desc: 'Thông tin sản phẩm, biểu phí, ưu đãi và quy trình phát hành thẻ tín dụng cá nhân.',
      srcs: ['s3://ecp-landing/the/tin-dung/'], ver: 'v3.0', owners: ['pm'], stewards: [],
      tags: [['CARD_PRODUCT', 'Thẻ tín dụng cá nhân'], ['BIZ_BLOCK', 'Khối Khách hàng cá nhân'], ['DOC_TYPE', 'Biểu phí']],
      counts: { pending: 2, unverified: 6 }, updated: '2026-10-15T11:05', approval: ['changes', 'agent'], stewardAgent: true, delegations: [], verifyTracked: true },
    { id: 'credit-corp', name: 'Quy trình tín dụng doanh nghiệp', desc: 'Bộ quy trình, quy định và hướng dẫn thẩm định cấp tín dụng cho khách hàng doanh nghiệp lớn và SME.',
      srcs: ['s3://ecp-landing/tin-dung/khdn/', 's3://ecp-landing/tuan-thu/chung/'], ver: 'v2.3', owners: ['nl'], stewards: [],
      tags: [['BIZ_BLOCK', 'Khối Khách hàng doanh nghiệp'], ['PROCESS', 'Thẩm định tín dụng'], ['RISK', 'Rủi ro tín dụng']],
      meta: [['Phòng ban', 'Khối Tín dụng'], ['Lĩnh vực', 'Tín dụng doanh nghiệp'], ['Yêu cầu tài sản bảo đảm', 'Có']],
      counts: { suggest: 1, pending: 3 }, updated: '2026-10-15T12:30', approval: ['changes', 'agent'], stewardAgent: true, pii: ['national_id', 'account_no', 'phone'],
      delegations: [
        { id: 'dl-1', steward: 'th', perms: ['changes'], active: true, by: 'nl', at: '2026-10-02T09:10' },
        { id: 'dl-2', steward: 'tt', perms: ['changes', 'agent'], active: true, by: 'nl', at: '2026-09-18T15:40', revoked: true, revokedAt: '2026-10-10T11:00', revokedBy: 'nl' }
      ] },
    { id: 'core-banking', name: 'Hướng dẫn Core Banking', desc: 'Tài liệu vận hành hệ thống Core Banking T24: giao dịch, tham số sản phẩm và xử lý sự cố.',
      srcs: ['s3://ecp-landing/van-hanh/core-banking/'], ver: 'v4.2', owners: ['vd'], stewards: [],
      tags: [['DOC_TYPE', 'Hướng dẫn'], ['DEPOSIT_PRODUCT', 'Tiền gửi thanh toán']],
      counts: { pending: 5, error: 2 }, updated: '2026-10-15T09:30', approval: ['evolution', 'changes', 'agent'], stewardAgent: false,
      delegations: [{ id: 'dl-3', steward: 'pl', perms: ['agent'], active: true, by: 'vd', at: '2026-09-30T10:00' }] },
    { id: 'faq-digital', name: 'FAQ Ngân hàng số', desc: 'Câu hỏi thường gặp về MSB mBank, eKYC, chuyển tiền và bảo mật tài khoản trực tuyến.',
      srcs: ['s3://ecp-landing/digital/faq/'], ver: 'v2.0', owners: ['dh'], stewards: [],
      tags: [['DEPOSIT_PRODUCT', 'Tiết kiệm online'], ['CUST_SEG', 'KH Cá nhân']],
      counts: { suggest: 1 }, updated: '2026-10-15T08:15', approval: ['changes'], stewardAgent: false, delegations: [] },
    { id: 'kyc-aml', name: 'Chính sách KYC/AML', desc: 'Quy định nhận biết khách hàng, phòng chống rửa tiền và tài trợ khủng bố áp dụng toàn hệ thống.',
      srcs: ['s3://ecp-landing/tuan-thu/kyc-aml/', 's3://ecp-landing/tuan-thu/chung/'], ver: 'v5.1', owners: ['hv', 'nl', 'pm'], stewards: [],
      tags: [['RISK', 'Rủi ro tuân thủ'], ['DEPARTMENT', 'Phòng Pháp chế']],
      counts: { error: 1, processing: 5 }, updated: '2026-10-12T10:05', approval: ['evolution', 'changes'], stewardAgent: false, delegations: [] },
    { id: 'hr', name: 'Quy định nhân sự', desc: 'Nội quy lao động, chính sách lương thưởng, nghỉ phép và đào tạo dành cho cán bộ nhân viên.',
      srcs: ['s3://ecp-landing/nhan-su/'], ver: 'v1.4', owners: ['bt'], stewards: [],
      tags: [['DOC_TYPE', 'Quy định'], 'Nhân sự'],
      counts: {}, updated: '2026-10-08T09:00', approval: ['changes'], stewardAgent: false, pii: false, delegations: [], active: false }
  ];
  var PII_TYPES = ['name', 'phone', 'email', 'customer_code', 'national_id', 'passport', 'account_no', 'dob', 'address'];
  // Document detail tags: Classification → Loại văn bản, Language → Ngôn ngữ (both from the taxonomy), plus the KB tags it carries
  var DOCS = {
    'qd-tdkhdn': { kb: 'credit-corp', tags: [['DOC_TYPE', 'Quy định'], ['LANGUAGE', 'Tiếng Việt'], ['BIZ_BLOCK', 'Khối Khách hàng doanh nghiệp'], ['PROCESS', 'Thẩm định tín dụng']] }
  };
  var NOW_ISO = '2026-10-15T14:30', NOW = new Date(NOW_ISO); // mock "now", matches the relative times used across the mockups

  // ---------- prototype state (this browser only) ----------
  var KEY = 'ecp-kb-mock';
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
  try { if (new URLSearchParams(location.search).get('mock') === 'reset') { localStorage.removeItem(KEY); Object.keys(localStorage).forEach(function (k) { if (/^ecp-(v3-kbver|kc-log)-|^ecp-v3-ontpresets$/.test(k)) localStorage.removeItem(k); }); } } catch (e) {}
  var STATE = load();
  /* KBs created in this browser (Tạo Knowledge Base modal): kept in STATE.__new and listed after the sample KBs */
  (STATE.__new || []).forEach(function (kb) { KBS.push(kb); });

  // ---------- people that CI ACL grants access to Knowledge Center (mock; the Steward picker lists only these) ----------
  var KC_ACL = ['nl', 'vd', 'dh', 'pm', 'hv', 'bt', 'th', 'pl', 'la', 'nh', 'tt'];
  // Knowledge Domain of a KB: only Enterprise Knowledge Graph is available in P1
  /* ontology presets a KB can use (Ontology Studio: Global + custom presets); default per sample KB */
  var ONT_PRESETS = [
    { id: 'global', name: 'Global', kind: 'GLOBAL', version: 6, approved: '05/11/2026', desc: 'Văn bản, điều khoản, sản phẩm, quy trình, đơn vị' },
    { id: 'tin-dung-dn', name: 'Tín dụng doanh nghiệp', kind: 'CUSTOM', version: 2, approved: '12/11/2026', desc: 'Điều khoản, phân khúc, chỉ tiêu, cấp phê duyệt, hồ sơ' },
    { id: 'the-tin-dung', name: 'Sản phẩm thẻ tín dụng', kind: 'CUSTOM', version: 2, approved: '28/10/2026', desc: 'Sản phẩm thẻ, biểu phí, ưu đãi, điều kiện phát hành' }
  ];
  var ONT_OF = { 'credit-corp': 'tin-dung-dn', card: 'the-tin-dung' };
  /* KB ID: generated by the system when the KB is created, never edited or reused (also after the KB is deactivated).
     Format KB-YYYY-NNNNN: year of creation (Asia/Bangkok) + a 5-digit sequence that restarts every year. Regex ^KB-\d{4}-\d{5}$. */
  var CODE_OF = { hr: 'KB-2025-00003', 'kyc-aml': 'KB-2025-00007', 'core-banking': 'KB-2025-00011', 'faq-digital': 'KB-2025-00014',
    'credit-corp': 'KB-2026-00002', card: 'KB-2026-00005', 'deposit-khcn': 'KB-2026-00009', 'unsecured-digital': 'KB-2026-00012' };
  function nextCode(at) {
    var y = at.slice(0, 4), n = 0;
    all().forEach(function (k) { var m = /^KB-(\d{4})-(\d{5})$/.exec(k.code || ''); if (m && m[1] === y) n = Math.max(n, +m[2]); });
    return 'KB-' + y + '-' + ('0000' + (n + 1)).slice(-5);
  }
  var DOMAINS = [{ id: 'ekg', name: 'Enterprise Knowledge Graph' }, { id: 'eag', name: 'Enterprise Architecture Graph', soon: true }];

  function persist() { try { localStorage.setItem(KEY, JSON.stringify(STATE)); return true; } catch (e) { return false; } }
  function nowIso() { var d = new Date(), z = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + 'T' + z(d.getHours()) + ':' + z(d.getMinutes()); }
  // change history of a KB (Overview › Lịch sử thay đổi), newest first. Written only after a successful save.
  // entry: { k: 'kb'|'meta'|'people', t: title, d: summary, at, by, diff: [[label, before, after]] }
  function logOf(id) { return ((STATE.__log || {})[id] || []).slice(); }
  function addLog(id, e) {
    STATE.__log = STATE.__log || {};
    e.at = e.at || nowIso(); e.by = e.by || me();
    (STATE.__log[id] = STATE.__log[id] || []).unshift(e);
    persist();
  }
  /* v3 · versions of a KB: each Publish in Quality › Knowledge Correction makes vX.Y+1 (with the published graph gN),
     a restore makes a new version from an old one. { v, g, at, by, note, ch: {add, mod, del}, snap: published graph | null, from }.
     Sample KBs start with a short fixture history (no graph snapshot: restoring one keeps the graph and records the version). */
  function verKey(id) { return 'ecp-v3-kbver-' + id; }
  function bumpVer(v) { var m = /^v(\d+)\.(\d+)$/.exec(v || ''); return m ? 'v' + m[1] + '.' + (+m[2] + 1) : 'v1.0'; }
  function versions(id) {
    var kb = get(id), l = null; try { l = JSON.parse(localStorage.getItem(verKey(id)) || 'null'); } catch (e) {}
    if (l) return l;
    if (!kb) return [];
    if (kb.created) return [{ v: 'v1.0', g: 'g0', at: (kb.created && kb.created.at) || nowIso(), by: (kb.owners || [])[0] || me(), note: 'Tạo Knowledge Base', ch: null, snap: null }];
    /* history always starts at v1.0: every minor of the current major, then one x.0 per older major */
    var m = /^v(\d+)\.(\d+)$/.exec(kb.ver || 'v1.0') || [0, 1, 0], vs = [], maj = +m[1], min = +m[2], who = (kb.owners || ['nl']);
    for (var j = min; j >= 0; j--) vs.push('v' + maj + '.' + j);
    for (var k = maj - 1; k >= 1; k--) vs.push('v' + k + '.0');
    var notes = ['Publish Knowledge Correction: sửa hạn mức SME, thêm quan hệ phê duyệt', 'Cập nhật từ Construction: 12 tài liệu mới', 'Hiệu chỉnh entity Điều khoản theo văn bản sửa đổi', 'Bổ sung tài liệu sửa đổi, cập nhật quan hệ thay thế', 'Rà soát ontology, gộp entity trùng'];
    return vs.map(function (v, i) {
      var last = i === vs.length - 1;
      return { v: v, g: 'g' + (vs.length - i), at: new Date(Date.UTC(2026, 10, 27 - i * 21, 10, 30)).toISOString().slice(0, 16), by: who[i % who.length], note: last ? 'Phiên bản đầu tiên: dựng Graph từ tài liệu ban đầu' : notes[i % notes.length], ch: last ? null : { add: 6 - i % 5, mod: 3 + i % 4, del: i % 2 }, snap: null };
    });
  }
  function addVersion(id, e) {
    var l = versions(id), kb = get(id); e.v = e.v || bumpVer((l[0] && l[0].v) || (kb && kb.ver)); e.at = e.at || nowIso(); e.by = e.by || me();
    l.unshift(e); try { localStorage.setItem(verKey(id), JSON.stringify(l)); } catch (x) {}
    save(id, { ver: e.v }); return e;
  }
  function slug(name) {
    var b = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'kb';
    var id = b, n = 2; while (base(id)) id = b + '-' + n++;
    return id;
  }
  function metaText(m) { return m.length ? m.map(function (r) { return r[0] + ' = ' + (window.ECP_MI ? ECP_MI.textLabel(r[0], r[1]) : r[1]); }).join('; ') : '—'; }
  function names(ids) { return ids.length ? ids.map(function (i) { return (PEOPLE[i] || [i])[0]; }).join(', ') : '—'; }
  /* Create KB in one step (POST /knowledge-bases mock): name, domain, desc, tags, stewards, meta. The Owner is the signed-in user
     (the server takes it from the session, never from the form). An empty KB starts no processing job.
     Returns { kb } or { err } (duplicate name; ?mock=createfail simulates a server error). */
  function ontName(id) { if (id === 'kb') return 'Ontology riêng của KB'; var p = ONT_PRESETS.filter(function (x) { return x.id === id; })[0]; return p ? p.name + ' v' + p.version : id; }
  function create(o) {
    var name = (o.name || '').trim();
    if (!name) return { err: 'Nhập tên Knowledge Base.', field: 'name' };
    if (new URLSearchParams(location.search).get('mock') === 'createfail') return { err: 'Không lưu được Knowledge Base (lỗi máy chủ, mã 503). Dữ liệu bạn nhập vẫn được giữ, hãy thử lại.' };
    if (all().some(function (k) { return k.name.trim().toLowerCase() === name.toLowerCase(); })) return { err: 'Đã có Knowledge Base tên "' + name + '". Hãy đặt tên khác.', field: 'name' };
    var owner = me() || 'nl', at = nowIso();
    var kb = { id: slug(name), code: nextCode(at), name: name, desc: (o.desc || '').trim(), domain: o.domain || 'ekg', ontology: o.ontology || 'kb', srcs: [], ver: 'v1.0', owners: [owner],
      stewards: [], tags: o.tags || [], meta: o.meta || [],
      counts: {}, updated: at, approval: ['changes', 'agent'], stewardAgent: false, delegations: [], created: { by: owner, at: at } };
    STATE.__new = (STATE.__new || []).concat([kb]);
    if (!persist()) { STATE.__new.pop(); return { err: 'Không lưu được Knowledge Base (bộ nhớ trình duyệt đầy). Hãy thử lại.' }; }
    KBS.push(JSON.parse(JSON.stringify(kb)));
    addLog(kb.id, { k: 'kb', t: 'Tạo Knowledge Base', d: 'KB ID: ' + kb.code + ' · Knowledge Domain: ' + DOMAINS[0].name, at: at, by: owner,
      diff: [['Owner', '', names(kb.owners)], ['Metadata', '', metaText(kb.meta)]] });
    return { kb: get(kb.id) };
  }
  function base(id) { for (var i = 0; i < KBS.length; i++) if (KBS[i].id === id) return KBS[i]; return null; }
  function get(id) {
    var b = base(id); if (!b) return null;
    var kb = JSON.parse(JSON.stringify(b)), o = STATE[id] || {};
    for (var k in o) kb[k] = o[k];
    if (o.src && !o.srcs) kb.srcs = [o.src]; // state saved before multi-path
    delete kb.src;
    if (kb.active === undefined) kb.active = true;
    if (kb.pii === undefined) kb.pii = [];
    if (!kb.pkgs) kb.pkgs = ['gwiki', 'sop', 'pwiki', 'concept'];
    if (!kb.meta) kb.meta = [];
    if (!kb.domain) kb.domain = 'ekg';
    if (!kb.ontology) kb.ontology = ONT_OF[kb.id] || 'global';
    if (!kb.code) kb.code = CODE_OF[kb.id] || '';
    return kb;
  }
  // keeps the rules that must survive any edit: delegations only for current Stewards and only for delegable permissions
  function clean(kb) {
    kb.delegations = (kb.delegations || []).map(function (d) {
      d.perms = d.perms.filter(function (p) { return kb.approval.indexOf(p) !== -1; });
      return d;
    }).filter(function (d) { return d.perms.length && kb.stewards.indexOf(d.steward) !== -1; });
    return kb;
  }
  function save(id, patch) {
    var kb = get(id); if (!kb) return null;
    for (var k in patch) kb[k] = patch[k];
    clean(kb);
    var o = STATE[id] || {};
    ['name', 'desc', 'srcs', 'tags', 'owners', 'stewards', 'approval', 'stewardAgent', 'active', 'delegations', 'counts', 'pii', 'pkgs', 'meta', 'ontology', 'ready', 'proc', 'docsN', 'ver'].forEach(function (f) { o[f] = kb[f]; });
    STATE[id] = o;
    if (!persist()) return null;
    return kb;
  }
  /* v3: the workspace starts empty. Sample KBs are listed only after "Dùng dữ liệu mẫu" (localStorage ecp-v3-sample);
     KBs created in this browser are always listed. get(id) still opens any KB by URL. */
  var SAMPLE_KEY = 'ecp-v3-sample';
  try { if (new URLSearchParams(location.search).get('mock') === 'reset') localStorage.removeItem(SAMPLE_KEY); } catch (e) {}
  function sampleOn() { try { return localStorage.getItem(SAMPLE_KEY) === '1'; } catch (e) { return false; } }
  function setSample(on) { try { if (on) localStorage.setItem(SAMPLE_KEY, '1'); else localStorage.removeItem(SAMPLE_KEY); } catch (e) {} }
  function all() { var s = sampleOn(); return KBS.filter(function (b) { return s || (STATE.__new || []).some(function (n) { return n.id === b.id; }); }).map(function (b) { return get(b.id); }); }
  /* a KB created here has no processed knowledge until its first upload finishes Construction (kb.ready) */
  function isEmpty(kb) { return !!(kb && kb.created && !kb.ready); }
  // KBs other than `except` whose Source Paths include `path`
  function sharedWith(path, except) { return all().filter(function (kb) { return kb.id !== except && kb.srcs.indexOf(path) !== -1; }); }

  // ---------- current user + access ----------
  var ROLE_USER = { owner: 'nl', admin: 'nl' };
  function role() { return document.documentElement.getAttribute('data-role') || 'owner'; }
  function me() { return ROLE_USER[role()] || null; }
  /* v3: every signed-in user has the same functional permissions in a Knowledge Base (no Owner / Admin gates) */
  var can = {
    edit: function () { return true; }, editKb: function () { return true; }, deactivate: function () { return true; },
    editOwners: function () { return true; }, editStewards: function () { return true; }, editApproval: function () { return true; },
    manageDelegation: function () { return true; }, upload: function (kb) { return kb.active !== false; }
  };

  // ---------- rendering ----------
  function statusList(kb) { var c = kb.counts || {}; return STATUS.filter(function (s) { return c[s.id] > 0; }); }
  function statusKeys(kb) { var l = statusList(kb).map(function (s) { return s.id; }); if (!l.length) l.push('clear'); l.push(kb.active ? 'active' : 'inactive'); return l.join(' '); }
  function statusTags(kb) {
    var c = kb.counts || {};
    return statusList(kb).map(function (s) {
      var n = c[s.id], one = n === 1, k = 'kbst.' + s.id + 'Tip' + (one ? '1' : '');
      return '<span class="chip ecp-st ecp-st-' + s.id + ' ' + s.chip + '" data-ecp-tip tabindex="0" data-i18n="kbst.' + s.id + '"' +
        ' data-i18n-attr="title:' + k + '" data-i18n-args="' + attrArgs({ n: n }) + '" title="' + esc(T(k, one ? s.tip[1] : s.tip[0], { n: n })) + '">' + esc(T('kbst.' + s.id, s.vi)) + '</span>';
    }).join('');
  }
  function tagsHtml(kb, opts) { return (kb.tags || []).map(function (t) { return TAXO.tagHtml(t, opts); }).join(''); }
  // role label + first person + "+N" (full list in the tooltip)
  function people(ids, label, av2, compact) {
    var first = PEOPLE[ids[0]] || ['–'], rest = ids.slice(1).map(function (i) { return (PEOPLE[i] || [i])[0]; });
    var more = rest.length ? '<span class="chip chip-neutral ecp-more" data-ecp-tip tabindex="0" title="' + esc(rest.join(', ')) + '">+' + rest.length + '</span>' : '';
    var nm = '<span class="person-n" title="' + esc(first[0]) + '">' + esc(first[0]) + '</span>'; // long names end in "…"
    if (compact) return '<span class="person" data-i18n-skip><span class="sr-only">' + label + ': </span><span class="av' + (av2 ? ' av-2' : '') + '" aria-hidden="true">' + esc(initials(first[0])) + '</span>' + nm + more + '</span>';
    return '<span class="person" data-i18n-skip><span class="av' + (av2 ? ' av-2' : '') + '" aria-hidden="true">' + esc(initials(first[0])) + '</span>' +
      '<span class="person-txt"><span class="muted">' + label + '</span><span class="person-name">' + nm + more + '</span></span></span>';
  }
  function relTime(iso) {
    var d = new Date(iso), lang = I && I.lang === 'en' ? 'en' : 'vi', rtf = new Intl.RelativeTimeFormat(lang, { numeric: 'auto' });
    var day = function (x) { return Math.floor(new Date(x.getFullYear(), x.getMonth(), x.getDate()) / 864e5); };
    var dd = Math.max(0, day(NOW) - day(d));   // a KB created in this browser is "newer" than the mock now: show it as just now
    if (dd === 0) { var h = Math.max(0, Math.round((NOW - d) / 36e5)); return h < 1 ? rtf.format(0, 'minute') : rtf.format(-h, 'hour'); }
    return dd < 7 ? rtf.format(-dd, 'day') : rtf.format(-Math.round(dd / 7), 'week');
  }
  function absTime(iso) { var d = new Date(iso); return I && I.fmtDate ? I.fmtDate(d) + ' ' + I.fmtDate(d, { hour: '2-digit', minute: '2-digit' }) : iso; }
  // [data-kb-rel="<iso>"]: "Cập nhật 2 giờ trước" (data-kb-rel-pre) or "2 giờ trước", re-written on language change
  function fmtRel(root) {
    Array.prototype.forEach.call((root || document).querySelectorAll('[data-kb-rel]'), function (el) {
      var iso = el.getAttribute('data-kb-rel'), t = relTime(iso);
      if (el.hasAttribute('data-kb-rel-pre')) t = T('kbm.updatedX', 'Cập nhật {t}', { t: I && I.lang === 'en' ? t : t.charAt(0).toLowerCase() + t.slice(1) });
      el.textContent = t;
      el.setAttribute('title', absTime(iso));
    });
  }
  if (I) I.onChange(function () { fmtRel(); });
  var ICO_DOTS = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></svg>';
  function actBtn(kb) {
    return '<button class="icon-btn ek-act-btn" type="button" aria-haspopup="menu" aria-expanded="false" aria-controls="ek-row-menu" aria-labelledby="ek-act-lbl kbn-' + kb.id + '">' + ICO_DOTS + '</button>';
  }
  function detailHref(kb) { return 'kb-workspace.html?kb=' + encodeURIComponent(kb.id); }
  function itemAttrs(el, kb) {
    el.setAttribute('data-kb', kb.id); el.setAttribute('data-name', kb.name);
    el.setAttribute('data-owner', kb.owners.join(' ')); el.setAttribute('data-steward', kb.stewards.join(' '));
    el.setAttribute('data-tags', (kb.tags || []).map(function (t) { return TAXO.toCode(typeof t === 'string' ? t : t[1]); }).join(' '));
    el.setAttribute('data-status', statusKeys(kb)); el.setAttribute('data-updated', kb.updated);
    el.classList.toggle('is-inactive', !kb.active);
  }
  function fillCard(el, kb) {
    itemAttrs(el, kb);
    el.innerHTML = '<div class="kb-head"><h2 class="kb-name" data-i18n-skip><a class="kb-link" id="kbn-' + kb.id + '" href="' + detailHref(kb) + '" title="' + esc(kb.name) + '">' + esc(kb.name) + '</a></h2>' + actBtn(kb) + '</div>' +
      '<p class="kb-desc clamp-2" data-i18n-skip>' + esc(kb.desc) + '</p>' +
      ((kb.tags || []).length ? '<div class="row-wrap kb-tags">' + tagsHtml(kb) + '</div>' : '') + // left out when there are no tags
      '<div class="people">' + people(kb.owners, 'Owner') + '</div>' +
      '<div class="kb-foot"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/></svg><span class="grow"><time datetime="' + kb.updated + '" data-kb-rel="' + kb.updated + '" data-kb-rel-pre></time></span>' +
        // web: the version chip is green on an active KB, neutral on an inactive one
        stChip(kb) + verChip(kb) + '</div>';
    fmtRel(el);
  }
  // v3: KB status on every card: Active / Inactive
  function stChip(kb) { return '<span class="chip ' + (kb.active ? 'chip-success' : 'chip-neutral') + ' kb-st">' + (kb.active ? 'Active' : 'Inactive') + '</span>'; }
  // version chip (grid + list): green = KB in effect, grey = expired (inactive); the tooltip names the state
  function verChip(kb) {
    var k = kb.active ? 'ek.stActive' : 'esr.statusExpired';
    return '<span class="chip ' + (kb.active ? 'chip-success' : 'chip-neutral') + ' kb-ver" data-ecp-tip tabindex="0" data-i18n-attr="title:' + k + '" title="' + esc(T(k, kb.active ? 'Đang hiệu lực' : 'Hết hiệu lực')) + '">' + esc(kb.ver) + '</span>';
  }
  function fillRow(tr, kb) {
    itemAttrs(tr, kb);
    var tags = kb.tags || [], shown = tags.slice(0, 2), rest = tags.slice(2);
    var more = rest.length ? '<span class="chip chip-neutral ecp-more" data-ecp-tip tabindex="0" data-i18n-skip title="' + esc(rest.map(function (t) { return TAXO.tipText(t) || (typeof t === 'string' ? t : t[1]); }).join(', ')) + '">+' + rest.length + '</span>' : '';
    tr.innerHTML = '<td class="ek-ck"><input type="checkbox" data-ek-check aria-labelledby="ek-sel-lbl kbn-' + kb.id + '"></td>' +
      '<td class="t-name"><a id="kbn-' + kb.id + '" data-i18n-skip href="' + detailHref(kb) + '" class="bold" title="' + esc(kb.name) + '">' + esc(kb.name) + '</a></td>' +
      '<td class="c-tags"><div class="ek-tags">' + (shown[0] ? TAXO.tagHtml(shown[0]) : '<span class="muted">—</span>') + (shown[1] ? '<span class="ek-tag-line">' + TAXO.tagHtml(shown[1]) + more + '</span>' : '') + '</div></td>' +
      '<td class="c-ver"><div class="ek-ver">' + verChip(kb) + '</div></td>' +
      '<td class="c-owner"><div class="ek-people">' + people(kb.owners, 'Owner', false, true) + '</div></td>' +
      '<td class="nowrap muted c-upd"><time datetime="' + kb.updated + '" data-kb-rel="' + kb.updated + '"></time></td>' +
      '<td class="ek-act">' + actBtn(kb) + '</td>';
    fmtRel(tr);
  }
  // Tags and status are left out of a card that has none; a row is kept only when a shown card needs it, so the
  // sections line up across the cards and no empty row adds a gap (row numbers go to .kb-grid as custom properties).
  function gridRows(grid) {
    var cards = Array.prototype.filter.call(grid.querySelectorAll('.kb-card'), function (c) { return !c.hidden; });
    var tags = cards.some(function (c) { return c.querySelector('.kb-tags'); }), status = cards.some(function (c) { return c.querySelector('.kb-status'); });
    var people = tags ? 4 : 3, statusRow = people + 1, foot = statusRow + (status ? 1 : 0);
    grid.style.setProperty('--kb-rows', foot); grid.style.setProperty('--kb-r-people', people);
    grid.style.setProperty('--kb-r-status', statusRow); grid.style.setProperty('--kb-r-foot', foot);
  }
  function card(kb) { var a = document.createElement('article'); a.className = 'card kb-card'; a.setAttribute('data-i18n-skip', ''); fillCard(a, kb); return a; }
  function row(kb) { var tr = document.createElement('tr'); fillRow(tr, kb); return tr; }
  function personOpt(id, av2) {
    var p = PEOPLE[id];
    return '<li><label><input type="checkbox" data-ek-opt value="' + id + '"><span class="av' + (av2 ? ' av-2' : '') + '" aria-hidden="true" data-i18n-skip>' + esc(initials(p[0])) + '</span><span class="ek-otext" data-i18n-skip>' + esc(p[0]) + '</span></label></li>';
  }
  // Overview: cards / rows and the Owner, Steward, Tag filter options, all from the same data
  function renderOverview() {
    var kbs = all(), grid = document.querySelector('[data-kb-render="grid"]'), tbody = document.querySelector('[data-kb-render="list"]');
    if (grid) kbs.forEach(function (kb) { grid.appendChild(card(kb)); });
    if (tbody) kbs.forEach(function (kb) { tbody.appendChild(row(kb)); });
    function uniq(f) { var seen = {}, out = []; kbs.forEach(function (kb) { f(kb).forEach(function (x) { var k = typeof x === 'string' ? x : x[1]; if (!seen[k]) { seen[k] = 1; out.push(x); } }); }); return out; }
    var own = document.querySelector('#fp-owner .ek-opts'), stw = document.querySelector('#fp-steward .ek-opts'), tag = document.querySelector('#fp-tag .ek-opts');
    if (own) own.innerHTML = uniq(function (kb) { return kb.owners; }).map(function (id) { return personOpt(id); }).join('');
    if (stw) stw.innerHTML = uniq(function (kb) { return kb.stewards; }).map(function (id) { return personOpt(id, true); }).join('');
    if (tag) tag.innerHTML = uniq(function (kb) { return kb.tags; }).map(function (t) {
      var n = typeof t === 'string' ? t : t[1];
      return '<li><label><input type="checkbox" data-ek-opt value="' + TAXO.toCode(n) + '"><span class="ek-otext">' + TAXO.tagHtml(t).replace(' tabindex="0"', '') + '</span></label></li>';
    }).join('');
    if (I) [grid, tbody, own, stw, tag].forEach(function (x) { if (x) I.apply(x); });
  }

  // ---------- shared confirm dialog + toast ----------
  function confirmDlg(o) {
    var d = document.getElementById('ecp-confirm');
    if (!d) {
      d = document.createElement('dialog'); d.id = 'ecp-confirm'; d.className = 'q-dialog ecp-confirm'; d.setAttribute('aria-labelledby', 'kcc-t'); d.setAttribute('aria-describedby', 'kcc-b');
      d.innerHTML = '<form method="dialog"><h2 id="kcc-t"></h2><p class="qd-body" id="kcc-b"></p><div class="qd-foot"><button value="cancel" class="btn btn-secondary" data-kcc-cancel></button><button value="ok" class="btn btn-danger" data-kcc-ok></button></div></form>';
      document.body.appendChild(d);
      d.addEventListener('close', function () { var f = d.__kcDone; d.__kcDone = null; if (f) f(d.returnValue === 'ok'); });
    }
    d.querySelector('#kcc-t').textContent = o.title;
    d.querySelector('#kcc-b').textContent = o.body;
    d.querySelector('[data-kcc-cancel]').textContent = T('common.cancel', 'Hủy');
    var ok = d.querySelector('[data-kcc-ok]'); ok.textContent = o.ok; ok.className = 'btn ' + (o.danger === false ? 'btn-primary' : 'btn-danger');
    d.returnValue = '';
    d.__kcDone = function (yes) { if (yes) o.onOk(); if (o.focus && o.focus.isConnected) o.focus.focus(); };
    d.showModal();
    d.querySelector('[data-kcc-cancel]').focus();
  }
  function toast(msg) {
    if (window.ECP_toast) { window.ECP_toast(msg); return; }
    var t = document.getElementById('q-toast');
    if (!t) { t = document.createElement('div'); t.id = 'q-toast'; t.className = 'q-toast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite'); document.body.appendChild(t); }
    t.hidden = false; t.textContent = msg;
    clearTimeout(t._h); t._h = setTimeout(function () { t.hidden = true; }, 4000);
  }

  // "PII restriction" value: Tắt / Bật · mọi loại / Bật · <types>
  // VI label from the kbe.piiT.* dictionary (tr returns the given fallback in vi)
  function piiType(x) { var k = 'kbe.piiT.' + x; return T(k, (I && I.dict.vi[k]) || x); }
  function piiLabel(pii) {
    if (!pii) return T('kbe.piiOff', 'Tắt');
    if (!pii.length) return T('kbe.piiAll', 'Bật · mọi loại');
    return T('kbe.piiSome', 'Bật · {types}', { types: pii.map(piiType).join(', ') });
  }
  // toast after Edit KB returns here: ?saved=<kb> (changes saved) or ?denied=<kb> (no edit right)
  function flash() {
    var u = new URLSearchParams(location.search), msg = u.get('saved') ? T('kbe.saved', 'Đã lưu thay đổi của tri thức') : u.get('denied') ? T('kbe.editNoPerm', 'Chỉ Owner của tri thức hoặc System Admin được chỉnh sửa') : '';
    if (!msg) return;
    u.delete('saved'); u.delete('denied');
    try { history.replaceState(null, '', location.pathname + (u.toString() ? '?' + u.toString() : '') + location.hash); } catch (e) {}
    setTimeout(function () { toast(msg); }, 0); // after screens.js has set up ECP_toast
  }

  // ---------- on load: overview cards / rows ([data-kb-render]) and Document detail tags ([data-doc-tags]) ----------
  // runs before screens.js / ek-overview.js handlers, which read the rendered items
  document.addEventListener('DOMContentLoaded', function () {
    if (document.querySelector('[data-kb-render]')) {
      renderOverview();
      /* v3: an empty workspace opens on the empty state (screens.js shows the [data-state-default] section) */
      var box = document.querySelector('[data-state-default]');
      if (box && !all().length) box.setAttribute('data-state-default', 'empty');
    }
    if (!document.querySelector('.wz')) flash();
    Array.prototype.forEach.call(document.querySelectorAll('[data-doc-tags]'), function (dd) {
      var doc = DOCS[dd.getAttribute('data-doc-tags')]; if (!doc) return;
      dd.innerHTML = doc.tags.map(function (t) { return TAXO.tagHtml(t, { full: true }); }).join(' ');
    });
  });

  // ---------- ADR-007 taxonomy / ontology presets (KB create step 3 "Governance", KB detail "Đổi preset") ----------
  // versions NEWEST FIRST; a preset with no published version is not choosable (left out of every select).
  // counts: ontology { e: entity types, r: relationships, tr: triples }, taxonomy { g: tag groups, v: tags }
  var PRESETS = {
    ontology: [
      { id: 'ont-global', name: 'Global', global: true, counts: { e: 24, r: 31, tr: 58 },
        versions: [{ v: 12, sum: 'Thêm quan hệ “bảo lãnh cho”' }, { v: 11, sum: 'Tách loại entity Khoản vay' }, { v: 10, sum: '' }] },
      { id: 'ont-tddn', name: 'Tín dụng doanh nghiệp', counts: { e: 28, r: 36, tr: 66 },
        versions: [{ v: 3, sum: 'Thêm Hạn mức theo ngành' }, { v: 2, sum: '' }, { v: 1, sum: 'Nhân bản từ Global v11' }] },
      { id: 'ont-retail', name: 'Bán lẻ (đang soạn)', counts: null, versions: [] }
    ],
    taxonomy: [
      { id: 'tax-global', name: 'Global', global: true, counts: { g: 9, v: 37 },
        versions: [{ v: 4, sum: 'Thêm nhóm tag Rủi ro' }, { v: 3, sum: '' }, { v: 2, sum: '' }] },
      { id: 'tax-retail', name: 'Khối Bán lẻ', counts: { g: 6, v: 22 }, versions: [{ v: 2, sum: 'Thêm sản phẩm thẻ' }, { v: 1, sum: '' }] },
      { id: 'tax-test', name: 'Taxonomy thử nghiệm', counts: null, versions: [] }
    ]
  };
  // the preset a KB uses (Global latest unless kb.presets says otherwise): { id, name, version, latest }
  var KB_PRESETS = { 'credit-corp': { ontology: ['ont-tddn', 3], taxonomy: ['tax-global', 3] } };
  function presetOf(kb, kind) {
    var pin = (KB_PRESETS[kb.id] || {})[kind], list = PRESETS[kind];
    var p = list.filter(function (x) { return pin ? x.id === pin[0] : x.global; })[0];
    return { id: p.id, name: p.name, version: pin ? pin[1] : p.versions[0].v, latest: p.versions[0].v };
  }

  window.ECP_KB = {
    versions: versions, addVersion: addVersion, bumpVer: bumpVer,
    PEOPLE: PEOPLE, PERMS: PERMS, DOCS: DOCS, PII_TYPES: PII_TYPES, piiLabel: piiLabel, piiType: piiType, get: get, all: all, save: save, base: base, sharedWith: sharedWith,
    person: function (id) { return PEOPLE[id] ? { id: id, name: PEOPLE[id][0], email: PEOPLE[id][1], ini: initials(PEOPLE[id][0]) } : null; },
    idByName: function (name) { for (var k in PEOPLE) if (PEOPLE[k][0] === name) return k; return null; },
    role: role, me: me, can: can, isEmpty: isEmpty, sampleOn: sampleOn, setSample: setSample,
    statusTags: statusTags, tagsHtml: tagsHtml, people: people, fillCard: fillCard, gridRows: gridRows, fillRow: fillRow, renderOverview: renderOverview,
    detailHref: detailHref, fmtRel: fmtRel, confirm: confirmDlg, toast: toast, esc: esc,
    PRESETS: PRESETS, presetOf: presetOf,
    KC_ACL: KC_ACL, DOMAINS: DOMAINS, ONT_PRESETS: ONT_PRESETS, ontName: ontName, create: create, logOf: logOf, addLog: addLog, names: names, metaText: metaText,
    choosable: function (kind) { return PRESETS[kind].filter(function (p) { return p.versions.length; }); }
  };
})();
