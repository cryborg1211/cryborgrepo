// Nội dung lộ trình. Sửa file này khi roadmap đổi (tên bài, tiêu chí, trọng số).
// Lưu ý: đổi số bài hoặc thứ tự bài sẽ làm lệch dữ liệu đã tích; nên xuất JSON sao lưu trước.
window.COURSE = {
  title: 'Lộ trình 5 tuần: dữ liệu, Claude và dashboard',
  weeks: 5,
  passKpi: 75,
  moduleMin: 60,
  modules: [
    {
      id: 'M1', name: 'Drive và bảo mật', short: 'Drive và bảo mật', weight: 20, hours: 4, weeks: [1], min: 75,
      intro: 'Học đầu tiên. Tài khoản Google dùng chung cho Drive, Gmail, Calendar và connector Claude, nên khóa tài khoản trước, rồi phân vùng, rồi bảo mật từng file, cuối cùng Docs và Sheets cơ bản.',
      tips: [
        'Bật xác minh 2 bước ngay trong buổi học, đừng để về nhà.',
        'Drive của tôi để nháp cá nhân; dữ liệu công việc để ở Drive dùng chung.',
        'File Hạn chế (khách, hợp đồng, lương) không bao giờ để “bất kỳ ai có link”.'
      ],
      exercises: [
        'Bảo mật tài khoản: bật xác minh 2 bước, chạy Kiểm tra bảo mật của Google, gỡ thiết bị và ứng dụng lạ; trên Claude Pro tắt mục cho phép dùng dữ liệu để cải thiện mô hình',
        'Phân vùng: Drive của tôi và Drive dùng chung; dựng 7 thư mục 00 đến 99; đặt tên NGAY_Nguon_NoiDung_vN',
        'Quyền từng file: phân loại Công khai, Nội bộ, Hạn chế; chia sẻ “Hạn chế”, đúng vai trò, chặn tải; rà quyền 10 file',
        'Docs và Sheets: lấy lại bản cũ bằng nhật ký phiên bản; góp ý bằng Đề xuất và Nhận xét; duyệt, chấp nhận hoặc từ chối góp ý',
        'Dùng thật ít nhất 3 ngày: file mới lưu đúng thư mục và đúng tên'
      ],
      criteria: [
        'Tài khoản bật xác minh 2 bước, không còn ứng dụng lạ có quyền Drive',
        'Thư mục chuẩn, từ 90% file mới đúng tên',
        'Không file Hạn chế nào để “bất kỳ ai có link”; người ngoài chỉ có quyền Người xem',
        'Khôi phục được bản cũ của một file; góp ý bằng Đề xuất và duyệt góp ý đúng cách'
      ],
      timed: { text: 'Tìm đúng 3 file và chuyển quyền 1 file từ “bất kỳ ai có link” về “Hạn chế”', minutes: 5 }
    },
    {
      id: 'M2', name: 'Mail, Calendar, Trello', short: 'Mail, lịch, Trello', weight: 5, hours: 3, weeks: [1], min: 60,
      intro: 'Học sau Drive vì gửi file qua mail dùng lại phần quyền file của M1. Trello học cuối vì thư Cc vào Trello sẽ thành thẻ để kéo vào bảng. Nhãn và bộ lọc Gmail do HR lo.',
      tips: [
        'Gửi file bằng link Drive thay vì đính kèm, chọn đúng quyền trước khi gửi.',
        'Mail đòi đăng nhập extranet hay xác nhận thanh toán: không bấm link, tự vào bằng địa chỉ đã lưu.',
        'Lưu địa chỉ Inbox Trello vào danh bạ Gmail tên “Trello Inbox” để Cc cho nhanh.'
      ],
      exercises: [
        'Gmail cơ bản: gửi, trả lời, chuyển tiếp, CC và BCC; gửi file bằng link Drive đúng quyền',
        'Tìm kiếm, lưu trữ và thùng rác: tìm theo người gửi; lưu trữ thư đã xong; lấy lại thư trong thùng rác',
        'Nhận diện mail giả và link độc: kiểm người gửi thật; đọc tên miền trước dấu / đầu tiên; nhận ra chữ giả, đuôi lạ, link rút gọn; file lạ, mã QR, trang xin quyền; báo cáo lừa đảo',
        'Calendar: nhận lời mời (Chấp nhận, Có thể, Không), vào Google Meet; tự tạo lịch hẹn có Meet mời đối tác, nhắc trước 15 phút',
        'Trello: mở bảng, thêm thẻ, đặt người và hạn, kéo thẻ; Cc thư vào Inbox Trello rồi kéo vào bảng; xem lịch Planner'
      ],
      criteria: [
        'Gửi 3 file bằng link Drive đúng quyền',
        'Nhận diện đúng 5/5 mail mẫu và 5/5 link mẫu thật hoặc giả',
        'Trả lời đúng 1 lời mời và tạo 1 lịch hẹn Meet có nhắc',
        'Từ 90% thẻ Trello có hạn và người phụ trách, có thẻ tạo từ thư Cc vào Trello'
      ],
      timed: { text: 'Cc 3 thư vào Trello, kéo vào bảng và đặt hạn; trả lời 1 lời mời họp', minutes: 10 }
    },
    {
      id: 'M3', name: 'Claude nghiên cứu thị trường và pháp lý', short: 'Claude nghiên cứu', weight: 15, hours: 5, weeks: [2], min: 60,
      intro: 'Claude tìm nhanh, người kiểm. Mọi số liệu và điều luật Claude đưa ra phải có link nguồn và được tự mở kiểm trước khi dùng.',
      tips: [
        'Đánh dấu từng thông tin: Đã kiểm, Chưa kiểm, Không tìm thấy. Mục Không tìm thấy thì bỏ.',
        'Vấn đề pháp lý quan trọng ghi vào cột “cần hỏi luật sư”.'
      ],
      exercises: [
        'Viết brief nghiên cứu: câu hỏi, khu vực, phân khúc, hạng sao, nguồn được phép',
        'Bảng so sánh đối thủ cùng phân khúc có link nguồn',
        'Danh mục pháp lý: tên văn bản, hiệu lực, link văn bản gốc',
        'Kiểm chứng ít nhất 10 thông tin với nguồn gốc',
        'Claude phân tích bảng giá; tự kiểm lại 3 con số',
        'Lưu vào 05_Nghien_cuu, ghi nguồn vào nhật ký'
      ],
      criteria: [
        'Mọi số liệu và điều luật có nguồn mở được',
        'Từ 90% mục đã kiểm chứng',
        'Phân biệt rõ sự thật, suy luận và chưa rõ',
        'Kết luận dẫn đến hành động (giá, khuyến mãi, việc cần hỏi luật sư)'
      ],
      timed: { text: 'Câu hỏi pháp lý mới: danh sách văn bản có link gốc, sai tối đa 1 mục', minutes: 20 }
    },
    {
      id: 'M4', name: 'Làm chủ Claude: prompt, cá nhân hóa, skill, agent', short: 'Làm chủ Claude', weight: 10, hours: 7, weeks: [2, 3], min: 60,
      intro: 'Giao việc cho Claude để kết quả ổn định, lặp lại được và an toàn. Dùng Claude Pro: có Projects, skill và connector; một số tính năng agent có thể không có trên Pro, kiểm trực tiếp trên tài khoản.',
      tips: [
        'Prompt đủ 5 phần: vai trò, bối cảnh, nhiệm vụ, định dạng đầu ra, ràng buộc.',
        'Không đưa dữ liệu Hạn chế vào Project, skill hay connector.',
        'Mọi việc Claude làm ra bên ngoài (gửi mail, sửa dữ liệu) phải qua bước người duyệt.'
      ],
      exercises: [
        'Prompt đủ 5 phần, có ví dụ mẫu; so sánh với prompt sơ sài',
        'Thư viện 10 prompt cho việc khách sạn, lưu vào 00_Quy_tac',
        'Cá nhân hóa: hướng dẫn cá nhân trong cài đặt, 1 Project có hướng dẫn và file tham chiếu',
        'Đóng gói một việc lặp lại (báo cáo giá hằng tuần) thành skill; chạy 3 lần',
        'Giao Claude việc nhiều bước qua connector, có điểm người duyệt',
        'Ghi lại việc đã giao cho Claude; đối chiếu 5 kết quả với dữ liệu gốc',
        'Skill kiểm tra link, thư, file nghi ngờ: dán link (không bấm) hoặc nội dung thư; Claude chỉ ra dấu hiệu lừa đảo, đánh cắp dữ liệu hay quyền truy cập, kết luận và cách xử lý'
      ],
      criteria: [
        'Prompt đủ 5 phần và cho kết quả dùng được',
        'Project có hướng dẫn và file tham chiếu, không chứa dữ liệu Hạn chế',
        'Skill cho cùng định dạng 3/3 lần',
        'Có điểm người duyệt trước mọi hành động ra bên ngoài, đúng 5/5 kết quả kiểm'
      ],
      timed: { text: 'Gom 20 đánh giá của khách thành 5 chủ đề, kết quả dùng được', minutes: 15 }
    },
    {
      id: 'M5', name: 'Thu thập dữ liệu và làm sạch, không code', short: 'Thu thập dữ liệu', weight: 15, hours: 6, weeks: [3, 4], min: 60,
      intro: 'Nguồn phải đạt 3 điều: được phép, uy tín, ổn định. Booking.com, Agoda, Traveloka, Tripadvisor, Google thường cấm thu thập tự động: chỉ dùng đường chính thức hoặc xem và nhập tay.',
      tips: [
        'Thứ tự ưu tiên: xuất chính thức, rồi công thức Sheets, rồi Claude thu thập hộ.',
        'Dữ liệu thô lưu nguyên trạng; chỉ sửa ở bản sạch và ghi lại mọi bước.'
      ],
      exercises: [
        'Chốt 3–4 bộ dữ liệu cần lấy và chọn nguồn',
        'Lập nhật ký nguồn dữ liệu bằng Sheets trong 00_Quy_tac; kiểm 3 điều cho mỗi nguồn và ghi vào',
        'Xuất chính thức từ extranet, PMS; hoặc mẫu Sheets nhập tay',
        'Công thức IMPORTHTML, IMPORTXML, IMPORTDATA cho trang được phép',
        'Claude thu thập hộ bằng skill hoặc agent từ M4; đối chiếu 5 dòng với trang gốc',
        'Lưu thô vào 01, làm sạch sang 02, ghi nhật ký làm sạch',
        'Kiểm chất lượng bằng công thức; không lấy dữ liệu cá nhân'
      ],
      criteria: [
        'Nguồn đạt 3 điều và có ghi lại việc kiểm tra',
        'Thô và sạch tách riêng',
        'Mỗi dòng truy được nguồn và thời điểm',
        'Ô trống dưới 5%, không dòng trùng'
      ],
      timed: { text: 'Chạy lại quy trình và cập nhật dữ liệu mới từ thô đến sạch', minutes: 20 }
    },
    {
      id: 'M6', name: 'Dashboard cho Ban Giám đốc', short: 'Dashboard', weight: 25, hours: 6, weeks: [4, 5], min: 60,
      intro: 'Google Sheets là bản gốc và nơi dựng dashboard. Claude và Excel chỉ đọc hoặc nhận bản xuất, không sửa ngược.',
      tips: [
        'Mỗi biểu đồ phải trả lời một câu hỏi ra quyết định.',
        'Link xuất bản CSV ai có link cũng xem được: chỉ dùng cho dữ liệu Công khai.'
      ],
      exercises: [
        'Phác 5–7 chỉ số: Công suất, ADR, RevPAR, chỉ số giá, điểm đánh giá, doanh thu theo nguồn',
        'Mô hình dữ liệu: bảng vận hành, giá đối thủ, đánh giá; khóa ngày và tên khách sạn',
        'Công thức SUMIFS, XLOOKUP, QUERY; kiểm chéo 5 số',
        'Dựng dashboard một trang trên Sheets, có cảnh báo màu',
        'Ghi nguồn, ngày cập nhật; phân quyền chỉ xem',
        'Claude rà dashboard, viết 3 nhận định; tự kiểm số',
        'Nối Claude, xuất Excel, kiểm số trên Excel khớp Sheets'
      ],
      criteria: [
        'Số khớp dữ liệu gốc (kiểm 5 số, cả Sheets và Excel)',
        'Mỗi biểu đồ trả lời một câu hỏi ra quyết định',
        'Có nguồn và ngày cập nhật',
        'Cập nhật và xuất không quá 10 phút'
      ],
      timed: { text: 'Thêm một chỉ số mới vào dashboard và kiểm lại số', minutes: 20 }
    },
    {
      id: 'M7', name: 'Capstone: báo cáo thị trường và giá', short: 'Capstone', weight: 10, hours: 4, weeks: [5], min: 75,
      intro: 'Chạy trọn chuỗi cho một câu hỏi thật, ví dụ có nên tăng giá cuối tuần tháng sau không.',
      tips: [
        'Mỗi ý trong khuyến nghị có số liệu và link nguồn.',
        'Bài bấm giờ là phép thử SOP: người chưa học làm theo được.'
      ],
      exercises: [
        'Chọn một câu hỏi thật',
        'Chạy trọn chuỗi: brief, Claude nghiên cứu, kiểm pháp lý và điều khoản, thu thập, làm sạch, dashboard',
        'Khuyến nghị một trang, mỗi ý có số liệu và nguồn',
        'SOP một trang để người khác cập nhật hằng tuần',
        'Trình bày 10 phút cho người ra quyết định'
      ],
      criteria: [
        'Truy ngược đủ chuỗi từ kết luận về nguồn',
        'Tuân thủ quy tắc dữ liệu và pháp lý đã ghi',
        'Người khác làm theo SOP được',
        'Khuyến nghị có số liệu hỗ trợ'
      ],
      timed: { text: 'Người khác cập nhật dashboard theo SOP, hỏi lại không quá 2 lần', minutes: 30 }
    }
  ],
  compliance: [
    'Thu thập từ nguồn mà điều khoản cấm hoặc chưa kiểm tra điều khoản',
    'Để dữ liệu Hạn chế ở chế độ “bất kỳ ai có link”, hoặc đưa vào Claude khi chưa được phép',
    'Dùng số liệu hoặc điều luật do Claude nêu mà chưa đối chiếu nguồn gốc',
    'Để Claude tự gửi mail, sửa dữ liệu gốc hoặc đăng nhập thay người mà không có bước duyệt'
  ]
};
