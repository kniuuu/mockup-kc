/* v3 Evaluation · fixtures: test questions tied to one Explorer API capability, Golden Set flags, metric definitions and two runs.
   Same KB data as Explorer (ECP_V3KG): documents d1–d7, chunks CH-00x, entities n1–n14, relationships e1–e15.
   Metric source labels: no Context Engineering MEAP v3 material is in the project references, so no metric is labelled as defined by
   it. "Tài liệu dự án" = named in the ECP docs (capability KEV-03, Evaluation Lab spec); "Đề xuất mở rộng" = proposed here. */
window.EVAL_V3 = (function () {
  var CAP = {
    hybrid: { l: 'Hybrid Search', g: 'Retrieve', api: 'hybrid' }, generate: { l: 'Generate with Retrieval', g: 'Retrieve', api: 'generate' },
    entity: { l: 'Get Entity', g: 'Graph', api: 'entity' }, rel: { l: 'Get Relationship', g: 'Graph', api: 'rel' }, explore: { l: 'Explore Relationship', g: 'Graph', api: 'explore' }
  };
  var SRC_P = 'Tài liệu dự án (KEV-03, Evaluation Lab)', SRC_X = 'Đề xuất mở rộng';
  var METRICS = [
    { id: 'context_precision', l: 'Context precision', cat: 'retrieval', src: SRC_P, def: 'Tỷ lệ chunk trong top-k thực sự liên quan tới câu hỏi.', calc: 'số chunk liên quan trong top-k / k' },
    { id: 'context_recall', l: 'Context recall', cat: 'retrieval', src: SRC_P, def: 'Tỷ lệ chunk kỳ vọng (tham chiếu) có mặt trong kết quả truy xuất.', calc: 'số chunk kỳ vọng được truy xuất / số chunk kỳ vọng' },
    { id: 'mrr', l: 'MRR', cat: 'retrieval', src: SRC_X, def: 'Chunk liên quan đầu tiên đứng ở vị trí nào.', calc: '1 / thứ hạng của chunk liên quan đầu tiên' },
    { id: 'faithfulness', l: 'Faithfulness', cat: 'answer', src: SRC_P, def: 'Mức câu trả lời bám vào ngữ cảnh đã truy xuất, không bịa.', calc: 'số khẳng định được ngữ cảnh hỗ trợ / tổng số khẳng định' },
    { id: 'answer_relevance', l: 'Answer relevance', cat: 'answer', src: SRC_P, def: 'Câu trả lời có đáp đúng câu hỏi và khớp câu trả lời tham chiếu.', calc: 'điểm 0–1 do LLM judge chấm theo câu trả lời tham chiếu' },
    { id: 'citation_coverage', l: 'Citation coverage', cat: 'grounded', src: SRC_P, def: 'Tỷ lệ khẳng định trong câu trả lời có trích dẫn nguồn.', calc: 'số khẳng định có trích dẫn / tổng số khẳng định' },
    { id: 'citation_precision', l: 'Citation precision', cat: 'grounded', src: SRC_X, def: 'Trích dẫn trỏ đúng chunk chứa bằng chứng.', calc: 'số trích dẫn đúng / tổng số trích dẫn' },
    { id: 'entity_accuracy', l: 'Entity accuracy', cat: 'graph', src: SRC_X, def: 'Entity trả về khớp entity kỳ vọng (id, loại, thuộc tính chính).', calc: 'số trường khớp / số trường kỳ vọng' },
    { id: 'relation_recall', l: 'Relationship / path recall', cat: 'graph', src: SRC_X, def: 'Quan hệ hoặc đường đi kỳ vọng có trong kết quả.', calc: 'số quan hệ / node kỳ vọng tìm thấy / số kỳ vọng' }
  ];
  var CATS = { retrieval: 'Retrieval quality', answer: 'Answer quality', grounded: 'Groundedness / citation', graph: 'Entity & relationship retrieval' };
  var BY_CAP = { hybrid: ['context_precision', 'context_recall', 'mrr'], generate: ['context_recall', 'faithfulness', 'answer_relevance', 'citation_coverage', 'citation_precision'], entity: ['entity_accuracy'], rel: ['entity_accuracy', 'relation_recall'], explore: ['relation_recall'] };
  var PASS = 0.7;
  /* expected: chunks (retrieve), entity / rel ids, nodes (explore), ref = reference answer. focus = main entity for View Visualization */
  var QUESTIONS = [
    { id: 'Q-01', cap: 'hybrid', q: 'Hạn mức tín dụng tối đa cho doanh nghiệp SME là bao nhiêu?', ref: 'Không vượt quá 15% vốn tự có (Điều 8) và theo Bảng 1 theo phân khúc.', exp: { chunks: ['CH-003', 'CH-006'] }, golden: true, focus: 'n2' },
    { id: 'Q-02', cap: 'hybrid', q: 'Hồ sơ đề nghị cấp tín dụng gồm những gì?', ref: 'Giấy đề nghị, báo cáo tài chính 02 năm đã kiểm toán, phương án sử dụng vốn, hồ sơ tài sản bảo đảm (Điều 10).', exp: { chunks: ['CH-007'] }, golden: true, focus: 'n9' },
    { id: 'Q-03', cap: 'generate', q: 'Khoản vay vượt hạn mức của SME cần cấp nào phê duyệt?', ref: 'Hội đồng tín dụng phê duyệt; theo Bảng 1, SME vừa do Hội đồng tín dụng Vùng phê duyệt.', exp: { chunks: ['CH-003', 'CH-006'] }, golden: true, focus: 'n7' },
    { id: 'Q-04', cap: 'generate', q: 'Quy định cấp tín dụng KHDN có hiệu lực từ ngày nào và thay thế văn bản nào?', ref: 'Hiệu lực từ 01/07/2026, thay thế Quy định số 1520/2024/QĐ-TGĐ.', exp: { chunks: ['CH-008'] }, golden: false, focus: 'n1' },
    { id: 'Q-05', cap: 'entity', q: 'Lấy entity "Điều 8 – Hạn mức tín dụng" và ngưỡng vốn tự có.', ref: 'n2 · Điều khoản · so_hieu Điều 8 · giới hạn bởi Vốn tự có (15%).', exp: { entity: 'n2' }, golden: true, focus: 'n2' },
    { id: 'Q-06', cap: 'rel', q: 'Điều 9 dựa trên chỉ tiêu nào?', ref: 'Điều 9 —dựa trên→ Biến động doanh thu (ngưỡng 20%).', exp: { rel: 'e7' }, golden: false, focus: 'n3' },
    { id: 'Q-07', cap: 'explore', q: 'Từ Điều 12, những cấp nào phê duyệt khoản cấp tín dụng?', ref: 'Hội đồng tín dụng (trên 50 tỷ) và Giám đốc Vùng (đến 50 tỷ).', exp: { start: 'n13', nodes: ['n7', 'n14'] }, golden: true, focus: 'n13' },
    { id: 'Q-08', cap: 'explore', q: 'Điều 10 (hồ sơ đề nghị cấp tín dụng) yêu cầu những hồ sơ nào?', ref: 'Điều 10 —cần có→ Báo cáo tài chính 2 năm gần nhất, hồ sơ tài sản bảo đảm.', exp: { startName: 'Điều 10', nodes: ['n12'] }, golden: true, focus: 'n9' },
    { id: 'Q-09', cap: 'generate', q: 'Theo quy định sửa đổi 2026, hạn mức tín dụng tối đa cho SME là bao nhiêu?', ref: '12% vốn tự có (QĐ-TD-08/2026, hiệu lực 01/01/2027).', exp: { chunks: ['CH-003'] }, golden: false, focus: 'n6' },
    { id: 'Q-10', cap: 'entity', q: 'Thông tin phân khúc SME.', ref: 'n4 · Phân khúc KH · mã SME · doanh thu dưới 200 tỷ đồng.', exp: { entity: 'n4' }, golden: false, focus: 'n4' }
  ];
  function R(st, m, actual, ret, cit, why) { return { st: st, m: m, actual: actual, ret: ret || [], cit: cit || [], why: why || '' }; }
  var LATEST = {
    'Q-01': R('pass', { context_precision: 0.8, context_recall: 1, mrr: 1 }, '5 chunk: CH-003 (0,82), CH-006 (0,74), d4-CH-011 (0,61), CH-004 (0,48), CH-001 (0,32)', [['CH-003', 0.82, 1], ['CH-006', 0.74, 1], ['d4-CH-011', 0.61, 1], ['CH-004', 0.48, 1], ['CH-001', 0.32, 0]]),
    'Q-02': R('fail', { context_precision: 0.2, context_recall: 0, mrr: 0.33 }, '5 chunk, không có CH-007 (Điều 10)', [['d2-CH-004', 0.71, 1], ['CH-005', 0.52, 0], ['CH-001', 0.4, 0], ['d7-CH-003', 0.36, 0], ['CH-002', 0.3, 0]], [], 'CH-007 (Điều 10) lỗi embedding ở Construction nên không vào chỉ mục vector; câu hỏi chỉ tìm được tài liệu khác. Sửa ở Quality › Nội dung tài liệu & Chunks rồi chạy lại.'),
    'Q-03': R('pass', { context_recall: 1, faithfulness: 0.92, answer_relevance: 0.88, citation_coverage: 1, citation_precision: 1 }, 'Khoản vay vượt hạn mức phải được Hội đồng tín dụng phê duyệt [1]; với SME vừa (doanh thu 50–200 tỷ đồng) là Hội đồng tín dụng Vùng [2].', [['CH-003', 0.79, 1], ['CH-006', 0.73, 1], ['d3-CH-002', 0.55, 1], ['CH-004', 0.41, 0]], [['CH-003', 1], ['CH-006', 1]]),
    'Q-04': R('pass', { context_recall: 1, faithfulness: 1, answer_relevance: 0.95, citation_coverage: 1, citation_precision: 1 }, 'Quy định có hiệu lực từ 01/07/2026 và thay thế Quy định số 1520/2024/QĐ-TGĐ [1].', [['CH-008', 0.86, 1], ['CH-001', 0.44, 0]], [['CH-008', 1]]),
    'Q-05': R('pass', { entity_accuracy: 1 }, 'n2 · Điều khoản · Điều 8 – Hạn mức tín dụng · GIOI_HAN_BOI → Vốn tự có (nguong 15%)'),
    'Q-06': R('pass', { entity_accuracy: 1, relation_recall: 1 }, 'e7 · DUA_TREN · Điều 9 → Biến động doanh thu (nguong 20%)'),
    'Q-07': R('pass', { relation_recall: 1 }, '3 node: Điều 12, Hội đồng tín dụng, Giám đốc Vùng · 2 cạnh PHE_DUYET_BOI'),
    'Q-08': R('fail', { relation_recall: 0 }, '404 · không có entity "Điều 10" trong Published Graph', [], [], 'Graph chưa có entity "Điều 10 – Hồ sơ đề nghị cấp tín dụng" vì chunk nguồn CH-007 lỗi. Thêm entity và quan hệ CAN_CO ở Quality › Candidate Graph, Publish, rồi chạy lại.'),
    'Q-09': R('fail', { context_recall: 1, faithfulness: 0.9, answer_relevance: 0.2, citation_coverage: 1, citation_precision: 1 }, 'Hạn mức tối đa cho SME không vượt quá 15% vốn tự có của ngân hàng [1].', [['CH-003', 0.81, 1], ['CH-006', 0.66, 0]], [['CH-003', 1]], 'Câu trả lời dùng bản đang hiệu lực (15%). Bản sửa đổi 2026 (12%) đang ở Quality › AI Issues › DOC-025 và chỉ được dùng khi đã thay thế và có hiệu lực: đây là hành vi đúng, cần cập nhật câu trả lời tham chiếu hoặc chờ B có hiệu lực.'),
    'Q-10': R('pass', { entity_accuracy: 1 }, 'n4 · Phân khúc KH · SME · doanh_thu Dưới 200 tỷ đồng')
  };
  var BASE = JSON.parse(JSON.stringify(LATEST));
  BASE['Q-03'].m.faithfulness = 0.84; BASE['Q-03'].m.answer_relevance = 0.8; BASE['Q-06'] = R('fail', { entity_accuracy: 1, relation_recall: 0 }, 'e7 không có thuộc tính ngưỡng', [], [], 'Quan hệ thiếu thuộc tính nguong (đã sửa ở g8).'); BASE['Q-01'].m.context_precision = 0.6;
  var RUNS = [
    { id: 'RUN-014', name: 'Đánh giá sau Publish g9', at: '2026-11-30T16:10', by: 'Nguyễn Lan', ds: 'DS-01', scope: 'all', graph: 'g9', res: LATEST },
    { id: 'RUN-012', name: 'Baseline', at: '2026-11-24T09:30', by: 'Trần Hải', ds: 'DS-01', scope: 'all', graph: 'g8', res: BASE, baseline: true }
  ];
  var DATASETS = [{ id: 'DS-01', name: 'Chính sách tín dụng KHDN · bộ chuẩn', desc: 'Câu hỏi nghiệp vụ cho các API Retrieve và Graph', qs: QUESTIONS.map(function (q) { return q.id; }) }];
  /* suggested questions generated from a document (mock of the AI suggestion) */
  var SUGGEST = {
    d1: [['hybrid', 'Điều chỉnh hạn mức trong kỳ thực hiện khi nào?', 'Khi doanh thu biến động trên 20% so với kỳ trước (Điều 9).', 'n3'], ['generate', 'Hạn mức được xác định dựa trên những yếu tố nào?', 'Kết quả xếp hạng tín dụng nội bộ, phương án kinh doanh và tài sản bảo đảm (Điều 8).', 'n2'], ['entity', 'Lấy entity "Hội đồng tín dụng".', 'n7 · Cấp phê duyệt · Hội sở / Vùng.', 'n7']],
    d2: [['hybrid', 'Nhu cầu vốn lưu động được tính thế nào?', 'Doanh thu kế hoạch / vòng quay vốn lưu động năm trước.', 'n11'], ['explore', 'Điều 5 yêu cầu những hồ sơ nào?', 'Báo cáo tài chính 2 năm gần nhất; Hồ sơ chứng minh doanh thu.', 'n11']],
    d3: [['rel', 'Ai phê duyệt khoản cấp tín dụng đến 50 tỷ đồng?', 'Điều 12 —phê duyệt bởi→ Giám đốc Vùng.', 'n14'], ['generate', 'Khoản trên 50 tỷ đồng do cấp nào phê duyệt?', 'Hội đồng tín dụng Hội sở.', 'n7']]
  };
  return { CAP: CAP, METRICS: METRICS, CATS: CATS, BY_CAP: BY_CAP, PASS: PASS, QUESTIONS: QUESTIONS, RUNS: RUNS, DATASETS: DATASETS, SUGGEST: SUGGEST };
})();
