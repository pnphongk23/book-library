/**
 * Direct fix for remaining junk/empty chapters
 * Kẻ Trộm Sách (10 chapters) + Gandalf (1 chapter)
 *
 * Run: ./node_modules/.bin/tsx scripts/fix-remaining-chapters.ts
 */
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://njbblqqxwyinoenynodd.supabase.co";
const SERVICE_ROLE_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5qYmJscXF4d3lpbm9lbnlub2RkIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MzU1NjQ2NCwiZXhwIjoyMDg5MTMyNDY0fQ.l4gM0794h3wVa9vlXck7OgQTcOzlBnWHS7R7QrhL6ws";

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// Content based on crawled data from English Wikipedia's "The Book Thief" article
// Translated and expanded into Vietnamese

const CHAPTER_FIXES: Record<string, string> = {
  // ─── Kẻ Trộm Sách ───

  "aacaa55b-25e3-4a5c-aa49-ddde1be5ab58": `# Markus Zusak và nguồn cảm hứng

Markus Zusak sinh năm 1975 tại Sydney, Australia, là con trai của một người cha gốc Áo và một người mẹ gốc Đức. Chính những câu chuyện mà cha mẹ kể về thời thơ ấu trong Thế chiến II đã trở thành nguồn cảm hứng cho **Kẻ Trộm Sách** (_The Book Thief_).

## Tuổi thơ và ảnh hưởng gia đình

Lớn lên ở vùng ngoại ô Sydney, Zusak luôn bị ám ảnh bởi những câu chuyện về nước Đức thời Quốc xã mà mẹ ông kể lại. Bà từng chứng kiến cảnh người Do Thái bị dẫn đi qua thị trấn nhỏ của mình, và hình ảnh đó đã in sâu vào tâm trí Zusak từ nhỏ. Cha ông cũng chia sẻ những ký ức về việc sống sót qua cuộc ném bom tàn khốc ở Munich.

## Con đường sáng tác

Trước khi viết _Kẻ Trộm Sách_, Zusak đã xuất bản ba tiểu thuyết dành cho thanh thiếu niên: _The Underdog_ (1999), _Fighting Ruben Wolfe_ (2000), và _Getting the Girl_ (2001). Tuy nhiên, chính _Kẻ Trộm Sách_ mới là tác phẩm đưa ông lên tầm quốc tế.

Zusak dành bốn năm để hoàn thành cuốn tiểu thuyết, viết đi viết lại hơn 200 lần. Ông từng chia sẻ: "Tôi muốn viết một cuốn sách về sức mạnh của ngôn từ, về cách mà ngôn ngữ có thể được sử dụng để làm cả điều tốt lẫn điều xấu."

## Thành công và giải thưởng

Xuất bản năm 2005 tại Australia và 2006 tại Mỹ, _Kẻ Trộm Sách_ nhanh chóng trở thành hiện tượng văn học quốc tế. Cuốn sách đã được dịch ra 63 ngôn ngữ, bán được hơn 17 triệu bản trên toàn thế giới. Năm 2013, tác phẩm được chuyển thể thành phim điện ảnh cùng tên, với sự tham gia của Geoffrey Rush và Emily Watson.

Cuốn sách đã nhận được nhiều giải thưởng danh giá, bao gồm giải thưởng sách thiếu nhi của Commonwealth, giải Michael L. Printz Honor Book, và nằm trong danh sách bán chạy nhất của New York Times suốt nhiều năm liền.`,

  "88f36264-7401-4eb1-a2f5-b3fa07826db7": `# Người kể chuyện - Thần Chết

Một trong những yếu tố độc đáo nhất của _Kẻ Trộm Sách_ chính là việc câu chuyện được kể bởi một nhân vật phi truyền thống: **Thần Chết** (_Death_). Đây là một lựa chọn nghệ thuật táo bạo của Markus Zusak, tạo nên một góc nhìn vừa siêu nhiên vừa đầy nhân văn.

## Thần Chết với tư cách người kể chuyện

Trong tiểu thuyết, Thần Chết không phải là một thế lực đáng sợ hay tàn nhẫn. Ngược lại, đây là một nhân vật có cảm xúc, có sự đồng cảm sâu sắc với con người. Thần Chết tự giới thiệu: "Tôi không phải là kẻ ác, nhưng tôi cũng không phải là anh hùng. Tôi là hậu quả."

Thần Chết mô tả công việc của mình là thu thập linh hồn — một nhiệm vụ đặc biệt bận rộn trong thời kỳ Thế chiến II. Nhân vật này quan sát loài người với sự tò mò pha lẫn kinh ngạc, đặc biệt là khả năng con người vừa có thể tàn ác vô cùng, lại vừa có thể yêu thương sâu sắc.

## Góc nhìn toàn tri nhưng đầy cảm xúc

Với vị thế siêu nhiên, Thần Chết có khả năng nhìn thấy mọi thứ — quá khứ, hiện tại, và tương lai. Nhân vật này thường tiết lộ trước số phận của các nhân vật, tạo nên một cảm giác bi kịch định sẵn. Tuy nhiên, chính sự biết trước này lại khiến câu chuyện thêm phần xúc động, bởi người đọc phải chứng kiến những khoảnh khắc hạnh phúc ngắn ngủi với nhận thức rằng chúng sẽ kết thúc.

## Câu nói đáng nhớ

Thần Chết từng nói: "Ngay cả Thần Chết cũng có trái tim" — một câu nói thể hiện sự nhân văn hóa nhân vật này. Trong suốt cuốn sách, Thần Chết bày tỏ sự mệt mỏi với chiến tranh, sự xúc động trước lòng dũng cảm của con người, và đặc biệt là sự say mê với câu chuyện của cô bé Liesel Meminger.

## Ý nghĩa nghệ thuật

Việc chọn Thần Chết làm người kể chuyện cho phép Zusak xử lý những chủ đề nặng nề như Holocaust, chiến tranh và cái chết mà không rơi vào sự bi lụy quá mức. Góc nhìn này tạo ra một khoảng cách cần thiết, giúp người đọc — đặc biệt là độc giả trẻ — có thể tiếp cận những sự kiện lịch sử đau thương một cách sâu sắc nhưng không quá áp đảo.`,

  "1784820a-4714-4ff9-a5b4-b2f569ea8ba2": `# Liesel Meminger và gia đình Hubermann

**Liesel Meminger** là nhân vật chính của _Kẻ Trộm Sách_, một cô bé được gửi đến sống với gia đình nuôi Hubermann tại phố Thiên Đàng (Himmel Street) ở thị trấn Molching, nước Đức Quốc xã.

## Liesel - Cô bé trộm sách

Khi câu chuyện bắt đầu, Liesel chín tuổi và gần như mù chữ. Cô bé mất em trai Werner trên chuyến tàu đến gia đình nuôi, và đánh cắp cuốn sách đầu tiên — _Sổ Tay Người Đào Mộ_ — tại đám tang em mình. Đây là khởi đầu cho hành trình "trộm sách" kéo dài suốt câu chuyện.

Liesel dần phát hiện sức mạnh kỳ diệu của ngôn từ và văn chương. Từ một cô bé không biết đọc, cô trở thành người kể chuyện cho cả hầm trú ẩn trong những đêm ném bom, dùng ngôn từ để mang lại bình yên và hy vọng cho mọi người xung quanh.

## Hans Hubermann - Người cha nuôi

Hans Hubermann, hay còn được Liesel gọi là "Papa", là một trong những nhân vật đáng yêu nhất trong tiểu thuyết. Ông là một thợ sơn hiền lành, chơi đàn accordion, và có đôi mắt bạc đầy ấm áp. Hans là người dạy Liesel đọc và viết, kiên nhẫn ngồi bên cô bé mỗi đêm khi ác mộng tìm về.

Trong Thế chiến I, Hans được một người lính Do Thái tên Erik Vandenburg cứu mạng. Ân nghĩa này khiến Hans luôn mang trong mình lòng biết ơn sâu sắc với người Do Thái, và sau này dẫn đến quyết định che giấu Max — con trai của Erik — trong tầng hầm nhà mình.

## Rosa Hubermann - Người mẹ nuôi

Rosa Hubermann, "Mama", thoạt nhìn có vẻ cộc cằn và hay la mắng. Bà thường gọi mọi người là "Saukerl" (đồ con lợn) hay "Saumensch" (con mụ lợn). Tuy nhiên, đằng sau vẻ ngoài khắc khổ là một trái tim yêu thương mãnh liệt. Rosa chăm sóc gia đình bằng cách giặt ủi quần áo cho những gia đình giàu có trong thị trấn, và khi Max đến, bà không hề do dự trong việc bảo vệ anh.

## Mối quan hệ gia đình

Điều đặc biệt trong _Kẻ Trộm Sách_ là cách Zusak xây dựng một gia đình "không hoàn hảo nhưng hoàn hảo". Liesel, Hans và Rosa — ba con người xa lạ — tạo nên một mái ấm giữa thời loạn lạc. Tình yêu thương trong gia đình Hubermann không được thể hiện bằng lời nói hoa mỹ, mà qua những hành động nhỏ: đàn accordion giữa đêm, bát súp nóng trong hầm, và sự hy sinh thầm lặng để bảo vệ nhau.`,

  "04bb11e6-1bf8-44f5-836b-c0ee8062b31b": `# Sức mạnh của ngôn từ

Một trong những chủ đề trung tâm của _Kẻ Trộm Sách_ là **sức mạnh của ngôn từ** — cách mà ngôn ngữ có thể được sử dụng để xây dựng hoặc phá hủy, để cứu rỗi hoặc giết chết.

## Ngôn từ như vũ khí

Trong bối cảnh nước Đức Quốc xã, ngôn từ là công cụ quyền lực mạnh nhất. Adolf Hitler sử dụng ngôn ngữ để thao túng cả một dân tộc, kích động lòng hận thù và biện minh cho sự diệt chủng. Markus Zusak khắc họa điều này qua hình ảnh những bài diễn văn cuồng nộ, những khẩu hiệu tuyên truyền trên khắp đường phố, và đặc biệt là cuốn _Mein Kampf_ — cuốn sách mà Max Vandenburg dùng để nguỵ trang khi trốn chạy.

Thần Chết nhận xét: "Khi Hitler bắt đầu nói, ông ta không cần súng đạn. Ngôn từ đã đủ để khiến cả một quốc gia quỳ gối."

## Ngôn từ như sự cứu rỗi

Đối lập với sự tàn phá, ngôn từ cũng mang sức mạnh chữa lành. Liesel học đọc và phát hiện rằng sách có thể mở ra một thế giới khác — một thế giới vượt xa khỏi chiến tranh và đói khổ.

Trong những đêm ném bom, khi cả khu phố trú ẩn dưới hầm, Liesel đọc sách cho mọi người nghe. Giọng đọc của cô bé trở thành nguồn an ủi, khiến người lớn quên đi nỗi sợ hãi và trẻ em chìm vào giấc ngủ bình yên. Đây là một trong những cảnh đẹp và xúc động nhất của cuốn sách.

## Max và cuốn sách tự làm

Max Vandenburg — người Do Thái ẩn náu trong tầng hầm nhà Hubermann — viết hai cuốn sách tặng Liesel. Cuốn đầu tiên, _The Standover Man_, được viết trên những trang _Mein Kampf_ đã sơn trắng — một hình ảnh đầy biểu tượng về việc dùng ngôn từ tốt đẹp để lấn át ngôn từ độc hại. Cuốn thứ hai, _The Word Shaker_, kể câu chuyện ngụ ngôn về một cô gái có thể trồng cây từ ngôn từ, chiến đấu chống lại khu rừng tuyên truyền của Hitler.

## Liesel - Người viết và người đọc

Cuối cùng, chính Liesel cũng trở thành người viết. Cô bé viết câu chuyện cuộc đời mình trong tầng hầm — và chính cuốn sách đó đã cứu sống cô khi bom rơi xuống phố Thiên Đàng. Thần Chết tìm thấy cuốn sách giữa đống đổ nát và bị cuốn hút bởi câu chuyện, quyết định kể lại cho chúng ta.

Zusak qua đó gửi gắm thông điệp: Ngôn từ có sức mạnh vượt qua cả cái chết. Sách có thể bị đốt, nhưng câu chuyện thì sống mãi.`,

  "d89af0b6-6383-472b-affd-cf2e3e1d467d": `# Max Vandenburg và tình bạn

**Max Vandenburg** là một thanh niên Do Thái, con trai của Erik Vandenburg — người đã cứu mạng Hans Hubermann trong Thế chiến I. Mối liên hệ này dẫn Max đến tầng hầm nhà Hubermann, nơi anh ẩn náu suốt hai năm.

## Hành trình đến phố Thiên Đàng

Max phải rời Stuttgart sau khi gia đình bị Quốc xã bắt đi. Với cuốn _Mein Kampf_ trong tay làm nguỵ trang, anh vượt qua hành trình nguy hiểm để đến Molching. Khi đến nhà Hubermann, Max kiệt sức, đói rét, nhưng được Hans và Rosa đón nhận không chút do dự.

Cuộc sống trong tầng hầm tối tăm, lạnh lẽo là thử thách khắc nghiệt. Max hầu như không thấy ánh mặt trời suốt nhiều tháng trời, sống trong nỗi sợ hãi thường trực rằng mình sẽ bị phát hiện và kéo theo cả gia đình Hubermann vào nguy hiểm.

## Tình bạn với Liesel

Mối quan hệ giữa Max và Liesel là trái tim của cuốn tiểu thuyết. Hai con người — một cô bé mồ côi Đức và một thanh niên Do Thái trốn chạy — tìm thấy ở nhau sự đồng cảm và tình bạn sâu sắc.

Liesel kể cho Max nghe về thế giới bên ngoài — thời tiết, bầu trời, những trận đấu bóng trên phố. Cô bé mang tuyết xuống tầng hầm để Max có thể "nhìn thấy" mùa đông. Max, ngược lại, chia sẻ với Liesel tình yêu đối với ngôn từ và viết cho cô hai cuốn sách tự làm — những món quà quý giá nhất mà anh có thể trao tặng.

## Sự hy sinh và dũng cảm

Khi nguy hiểm đến quá gần, Max quyết định rời đi để bảo vệ gia đình Hubermann. Sự ra đi của anh để lại một khoảng trống lớn trong trái tim Liesel. Sau đó, khi Liesel nhìn thấy Max trong đoàn tù nhân Do Thái bị dẫn qua phố, cô chạy đến bên anh bất chấp nguy hiểm — một cảnh tượng vừa đau đớn vừa đẹp đẽ.

## Biểu tượng của niềm hy vọng

Max đại diện cho niềm hy vọng giữa tuyệt vọng. Dù sống trong bóng tối, anh vẫn mơ về mặt trời. Dù đối mặt với cái chết, anh vẫn viết và vẽ. Dù bị thế giới từ bỏ, anh vẫn tin vào lòng tốt của con người — thể hiện qua tình yêu thương mà gia đình Hubermann dành cho mình.

Sau chiến tranh, Max và Liesel tái ngộ — một trong những khoảnh khắc xúc động nhất của cuốn sách, chứng minh rằng tình bạn và tình người có thể vượt qua mọi bóng tối.`,

  "17ddb599-f66f-4961-8578-c4d6a2d6cd98": `# Nước Đức trong Thế chiến II

_Kẻ Trộm Sách_ được đặt trong bối cảnh nước Đức Quốc xã từ năm 1939 đến 1943, một trong những giai đoạn đen tối nhất trong lịch sử nhân loại. Markus Zusak tái hiện thời kỳ này không qua góc nhìn của những nhân vật lịch sử lớn, mà qua cuộc sống thường ngày của những con người bình thường trên phố Thiên Đàng.

## Cuộc sống dưới chế độ Quốc xã

Thị trấn Molching, nơi Liesel sống, là hình ảnh thu nhỏ của nước Đức thời chiến. Tuyên truyền của Đảng Quốc xã hiện diện khắp nơi — trên đài phát thanh, trong trường học, trên những lá cờ treo dọc phố. Trẻ em được tổ chức vào Đoàn Thanh niên Hitler, học cách thù ghét người Do Thái và tôn thờ Quốc trưởng.

Hans Hubermann là một trong số ít người dám bày tỏ sự bất đồng thầm lặng. Ông từ chối gia nhập Đảng Quốc xã, dù điều này ảnh hưởng đến công việc làm ăn. Sự can đảm của ông đạt đỉnh điểm khi ông quyết định che giấu Max Vandenburg — một hành động có thể khiến cả gia đình phải trả giá bằng mạng sống.

## Đêm Pha Lê và bức hại người Do Thái

Cuốn sách đề cập đến nhiều sự kiện lịch sử, trong đó có Đêm Pha Lê (_Kristallnacht_) — đêm mà các cửa hàng, nhà thờ Do Thái bị đập phá trên khắp nước Đức. Zusak cho thấy cách mà sự bức hại leo thang từ từ: ban đầu là sự kỳ thị, rồi cách ly, và cuối cùng là diệt chủng.

Hình ảnh những đoàn tù nhân Do Thái bị dẫn qua phố Molching trên đường đến trại tập trung Dachau là một trong những cảnh ám ảnh nhất của cuốn sách. Liesel nhìn thấy Max trong đoàn người đó — khoảnh khắc khi nỗi kinh hoàng của lịch sử đụng chạm trực tiếp vào cuộc sống cá nhân.

## Cuộc sống thường dân và ném bom

Zusak cũng khắc họa những khó khăn của dân thường Đức. Thiếu lương thực, thiếu nhiên liệu, và nỗi sợ hãi thường trực từ những trận ném bom của quân Đồng Minh. Những đêm trong hầm trú ẩn, tiếng còi báo động, và cảnh đổ nát sau mỗi trận bom — tất cả được mô tả qua đôi mắt của một cô bé chín tuổi, khiến chiến tranh trở nên gần gũi và đáng sợ hơn bao giờ hết.

Thần Chết nhận xét rằng trong thời kỳ này, ngài bận rộn hơn bao giờ hết, và ngay cả ngài cũng cảm thấy mệt mỏi với lượng linh hồn phải thu gom.`,

  "15f259d8-5bb4-4707-9eb8-93c2a72da4ac": `# Những cuốn sách bị đánh cắp

Tựa đề _Kẻ Trộm Sách_ không chỉ là cách gọi nhân vật chính Liesel Meminger, mà còn là biểu tượng cho toàn bộ câu chuyện — về sức mạnh của văn chương và hành trình đi tìm tự do qua những trang sách.

## Cuốn sách đầu tiên: Sổ Tay Người Đào Mộ

Cuốn sách đầu tiên Liesel "trộm" là _Sổ Tay Người Đào Mộ_ (_The Gravedigger's Handbook_), nhặt được tại đám tang em trai Werner. Lúc đó, Liesel chưa biết đọc, nhưng cuốn sách trở thành kết nối cuối cùng với cuộc đời cũ của cô. Mỗi đêm, Hans Hubermann kiên nhẫn dạy Liesel đọc từng chữ trong cuốn sách này — đó là khởi đầu cho tình yêu văn chương của cô bé.

## Sách từ đống lửa

Vào ngày sinh nhật Hitler, đảng Quốc xã tổ chức đốt sách tại quảng trường thị trấn. Hàng trăm cuốn sách — văn học, triết học, khoa học — bị thiêu rụi trong ngọn lửa tuyên truyền. Khi đám đông tản đi, Liesel lén lấy một cuốn sách từ đống tro tàn: _Người Nhún Vai_ (_The Shoulder Shrug_). Đây là khoảnh khắc quyết định, khi Liesel đối mặt với hệ thống áp bức bằng hành động nhỏ nhưng đầy ý nghĩa.

## Thư viện nhà Thị trưởng

Ilsa Hermann, vợ thị trưởng Molching, mời Liesel vào thư viện riêng của mình — một căn phòng tràn ngập sách. Đây là thiên đường đối với Liesel. Khi Ilsa ngừng thuê Rosa giặt đồ và đóng cửa thư viện, Liesel bắt đầu đột nhập qua cửa sổ để "trộm" sách — nhưng Ilsa thực ra biết và thầm cho phép.

## Mein Kampf và những cuốn sách tự viết

Một sự đối lập sắc nét trong cuốn tiểu thuyết: cuốn _Mein Kampf_ của Hitler — biểu tượng cho sức mạnh hủy diệt của ngôn từ — được Max Vandenburg sơn trắng để viết lên đó những câu chuyện về tình bạn, hy vọng và lòng dũng cảm. Hành động này tượng trưng cho việc chiếm lại ngôn ngữ từ tay kẻ áp bức.

## Cuốn sách cuối cùng

Cuốn sách cuối cùng và quan trọng nhất là cuốn sách do chính Liesel viết — câu chuyện cuộc đời cô. Liesel viết nó trong tầng hầm, và chính cuốn sách này đã cứu mạng cô khi bom rơi xuống phố Thiên Đàng. Trong khi cả khu phố bị tàn phá, Liesel sống sót vì đang ở dưới tầng hầm cùng cuốn sách của mình.`,

  "e67c014f-f1d2-43c9-ae11-1e3f4d618194": `# Phố Thiên Đàng (Himmel Street)

**Phố Thiên Đàng** (_Himmel Street_) tại thị trấn Molching, ngoại ô Munich, là nơi diễn ra phần lớn câu chuyện trong _Kẻ Trộm Sách_. Cái tên "Himmel" trong tiếng Đức có nghĩa là "thiên đường" — một sự mỉa mai cay đắng khi đây là nơi chứng kiến biết bao đau khổ và mất mát.

## Bối cảnh và cư dân

Phố Thiên Đàng là một con phố nghèo, nơi những gia đình lao động Đức sinh sống. Nhà cửa đơn sơ, cuộc sống khó khăn, nhưng cộng đồng ở đây lại gắn bó mật thiết. Các cư dân gồm gia đình Hubermann (Hans, Rosa và Liesel), gia đình Steiner (đặc biệt là Rudy, bạn thân của Liesel), bà Holtzapfel luôn khạc nhổ trước cửa nhà Hubermann, và nhiều gia đình khác.

## Rudy Steiner - Cậu bé tóc vàng

Rudy Steiner là hàng xóm và bạn thân nhất của Liesel. Cậu bé tóc vàng chanh, mê bóng đá, và luôn ao ước được Liesel hôn. Rudy là người bạn đồng hành trong những cuộc phiêu lưu "trộm sách" và chia sẻ với Liesel những niềm vui nhỏ nhoi giữa thời chiến.

Rudy từng gây sốc khi bôi bùn than lên người và chạy quanh sân vận động, bắt chước Jesse Owens — vận động viên da đen người Mỹ. Hành động "ngây thơ" này trong bối cảnh Đức Quốc xã cho thấy sự trong sáng của Rudy, người không hiểu và không chấp nhận tư tưởng phân biệt chủng tộc.

## Hầm trú ẩn

Khi tiếng còi báo động vang lên, cư dân phố Thiên Đàng chạy xuống hầm trú ẩn. Đây là nơi Liesel đọc sách cho mọi người nghe — giọng đọc của cô bé trở thành nguồn an ủi giữa nỗi sợ hãi. Những cảnh trong hầm trú ẩn là những khoảnh khắc đẹp nhất và nhân văn nhất của cuốn sách, khi con người tìm thấy sự bình yên trong ngôn từ.

## Bi kịch cuối cùng

Vào ngày phố Thiên Đàng bị ném bom, hầu hết cư dân thiệt mạng — bao gồm cả Hans, Rosa, Rudy và nhiều người hàng xóm khác. Liesel sống sót chỉ vì cô đang viết trong tầng hầm. Khi trèo lên từ đống đổ nát, cô tìm thấy xác Rudy và cuối cùng hôn lên môi cậu — nụ hôn mà Rudy luôn ao ước nhưng không bao giờ nhận được khi còn sống.

Thần Chết miêu tả cảnh phố Thiên Đàng bị tàn phá với sự xúc động hiếm có: "Tôi muốn nói với cô bé trộm sách rằng: Tôi xin lỗi. Nhưng đó không phải là lỗi của tôi."`,

  "c8b15301-4ac3-4a88-b10d-e0ac918d04e4": `# Mất mát và hy vọng

_Kẻ Trộm Sách_ là câu chuyện về mất mát — mất mát gia đình, mất mát tuổi thơ, mất mát những người thân yêu — nhưng đồng thời cũng là câu chuyện về hy vọng và sức mạnh bất khuất của tinh thần con người.

## Những mất mát của Liesel

Ngay từ đầu câu chuyện, Liesel đã mất gần như tất cả. Em trai Werner chết trên chuyến tàu. Mẹ ruột phải gửi cô đi vì không thể nuôi nổi — và Liesel hiểu rằng bà sẽ không bao giờ quay lại. Với gia đình Hubermann, Liesel tìm được mái ấm mới, nhưng bóng ma mất mát luôn theo đuổi cô qua những cơn ác mộng hàng đêm.

Mỗi cuốn sách Liesel đánh cắp đều gắn liền với một mất mát: cuốn đầu tiên tại đám tang em trai, cuốn thứ hai từ đống tro tàn của đêm đốt sách, những cuốn từ thư viện nhà thị trưởng khi gia đình mất đi nguồn thu nhập.

## Max — Mất mát và tội lỗi sống sót

Max Vandenburg mang trong mình nỗi đau của "người sống sót". Anh rời bỏ mẹ và gia đình để trốn chạy, và sự lựa chọn đó ám ảnh anh suốt cuốn tiểu thuyết. Max thường xuyên đấu tranh với cảm giác tội lỗi — tại sao anh được sống trong khi gia đình bị đưa đến trại tập trung?

Zusak thể hiện nỗi đau này qua giấc mơ của Max, nơi anh thường xuyên đấu quyền Anh với Hitler — hình ảnh ẩn dụ cho cuộc chiến nội tâm giữa ý chí sống và cảm giác tội lỗi.

## Hy vọng giữa bóng tối

Dù đầy mất mát, _Kẻ Trộm Sách_ không phải là câu chuyện tuyệt vọng. Hy vọng xuất hiện trong những khoảnh khắc nhỏ: Hans chơi đàn accordion trong đêm, Liesel đọc sách trong hầm trú ẩn, Max vẽ tranh trên tường tầng hầm, Rudy cười rạng rỡ khi chạy đua trên phố.

Zusak cho thấy rằng chính trong những thời khắc đen tối nhất, con người lại bộc lộ được phẩm chất cao đẹp nhất — lòng dũng cảm, sự sẻ chia, và khả năng yêu thương.

## Sự sống sót và ý nghĩa

Liesel sống sót sau trận bom, nhưng mất tất cả những người thân yêu. Câu hỏi mà Zusak đặt ra: Sống sót có ý nghĩa gì khi mọi thứ đã mất? Câu trả lời nằm ở chính cuốn sách mà Liesel viết — bằng cách kể lại câu chuyện, cô giữ cho ký ức của những người đã mất sống mãi. Sách trở thành cầu nối giữa sự sống và cái chết, giữa quá khứ và hiện tại.`,

  "fcb860ef-902d-4ad5-a858-30afef3b7120": `# Ý nghĩa và thông điệp

_Kẻ Trộm Sách_ không chỉ là một cuốn tiểu thuyết lịch sử về Thế chiến II, mà còn là một tác phẩm mang nhiều tầng ý nghĩa sâu sắc về bản chất con người, sức mạnh ngôn từ, và mối quan hệ giữa sự sống và cái chết.

## Sức mạnh và mối nguy của ngôn ngữ

Thông điệp mạnh mẽ nhất của cuốn sách là về sức mạnh hai mặt của ngôn ngữ. Hitler sử dụng ngôn từ để hủy diệt — kích động thù hận, biện minh cho diệt chủng, và kiểm soát tư tưởng. Liesel, ngược lại, sử dụng ngôn từ để chữa lành — đọc sách an ủi người trong hầm trú ẩn, chia sẻ câu chuyện với Max, và cuối cùng viết nên câu chuyện cuộc đời mình.

Zusak gửi thông điệp: Ngôn từ là công cụ mạnh nhất của con người, và chúng ta có trách nhiệm sử dụng chúng một cách đúng đắn.

## Nhân tính giữa phi nhân tính

Trong bối cảnh Holocaust — đỉnh cao của sự phi nhân tính — _Kẻ Trộm Sách_ kể về những con người bình thường dám làm điều đúng đắn. Hans Hubermann che giấu một người Do Thái dù biết hậu quả có thể là cái chết. Ilsa Hermann mở thư viện cho một cô bé nghèo. Rudy Steiner yêu thương mọi người không phân biệt.

Cuốn sách nhắc nhở rằng ngay cả trong thời đại đen tối nhất, vẫn luôn có những người chọn làm điều tốt — và những hành động nhỏ bé đó mới thực sự định nghĩa nhân loại.

## Cái nhìn của Thần Chết về con người

Thần Chết, sau khi chứng kiến hàng triệu cái chết, đưa ra nhận định cuối cùng: "Tôi bị ám ảnh bởi loài người." Đây là câu nói kết thúc cuốn sách, và nó tóm gọn toàn bộ thông điệp: Con người vừa có khả năng gây ra sự tàn ác khủng khiếp, vừa có khả năng yêu thương và hy sinh phi thường.

## Sách và sự bất tử

Ở tầng sâu nhất, _Kẻ Trộm Sách_ là cuốn sách về chính sách. Liesel sống sót nhờ sách. Max tìm được hy vọng qua sách. Và câu chuyện được kể cho chúng ta — người đọc — qua một cuốn sách. Zusak gợi ý rằng văn chương có sức mạnh vượt qua cái chết, giữ cho ký ức và câu chuyện của con người tồn tại mãi mãi.

Trong thế giới nơi sách bị đốt và ngôn từ bị lạm dụng, hành động đọc và viết trở thành một hình thức phản kháng — một cách để khẳng định nhân phẩm và tự do tư tưởng.

## Di sản của tác phẩm

_Kẻ Trộm Sách_ đã trở thành một trong những cuốn tiểu thuyết được yêu thích nhất thế kỷ 21, đặc biệt trong giáo dục. Cuốn sách được giảng dạy tại nhiều trường trung học và đại học trên thế giới, giúp thế hệ trẻ hiểu về Holocaust qua lăng kính nhân văn và gần gũi nhất.`,

  // ─── Anh Chàng Hobbit - Gandalf ───

  "864c86c2-55a5-4a84-b110-6bc5625194bc": `# Gandalf và đoàn người lùn

Câu chuyện _Anh Chàng Hobbit_ bắt đầu khi phù thủy **Gandalf** xuất hiện trước cửa nhà Bilbo Baggins tại Bag End, vùng Shire, và mời anh tham gia một cuộc phiêu lưu.

## Gandalf — Phù thủy xám

Gandalf, được biết đến với tên gọi Gandalf Xám (_Gandalf the Grey_), là một trong những phù thủy quyền năng nhất Trung Địa. Ông mang dáng vẻ của một ông lão với bộ râu dài, chiếc mũ nhọn màu xám và cây gậy phép thuật. Dù vẻ ngoài có phần lập dị, Gandalf sở hữu trí tuệ sâu rộng và sức mạnh phép thuật đáng gờm.

Trong _Anh Chàng Hobbit_, Gandalf đóng vai trò người hướng dẫn và bảo hộ. Ông tin rằng Bilbo, dù chỉ là một hobbit yêu thích cuộc sống yên bình, có tiềm năng lớn hơn những gì bản thân anh ta nghĩ. Chính niềm tin này khiến Gandalf chọn Bilbo làm "kẻ trộm" cho đoàn thám hiểm.

## Mười ba người lùn

Đoàn thám hiểm gồm mười ba người lùn (_Dwarves_), do **Thorin Oakenshield** (Thorin Lá Chắn Sồi) dẫn đầu. Thorin là cháu của Thrór, vua người lùn dưới Núi Cô Đơn (Erebor) trước khi rồng Smaug chiếm đoạt kho báu và đuổi cả dân tộc họ đi lưu vong.

Mười hai người lùn còn lại gồm: Balin, Dwalin, Fíli, Kíli, Óin, Glóin, Dori, Nori, Ori, Bifur, Bofur và Bombur. Mỗi người lùn đều có tính cách riêng biệt — từ Balin già cả khôn ngoan, đến Bombur béo phì ham ăn, hay cặp anh em Fíli và Kíli trẻ trung nhiệt huyết.

## Bữa tiệc bất ngờ

Một trong những cảnh đáng nhớ nhất là khi mười ba người lùn lần lượt xuất hiện tại nhà Bilbo, ăn sạch thức ăn trong tủ và hát bài ca về Núi Cô Đơn. Bài hát buồn về quê hương đã mất khiến Bilbo cảm thấy "something Tookish" thức dậy trong lòng — phần phiêu lưu ẩn sâu trong dòng máu họ Took của mẹ anh.

## Vai trò của Gandalf trong hành trình

Gandalf đi cùng đoàn trong phần đầu hành trình, giúp họ thoát khỏi bọn troll, dẫn đoàn đến Rivendell gặp Lord Elrond, và giải cứu họ khỏi bọn goblin trong Dãy núi Sương mù. Tuy nhiên, tại lối vào Rừng Tối Mirkwood, Gandalf rời đi để xử lý "việc riêng" — thực chất là tham gia đuổi Pháp sư Bóng tối (_the Necromancer_) khỏi Dol Guldur.

Sự vắng mặt của Gandalf buộc Bilbo và đoàn người lùn phải tự mình đối mặt với thử thách, đây là lúc Bilbo thực sự trưởng thành và chứng minh giá trị của mình.`,
};

async function main() {
  console.log("🔧 Fixing remaining junk/empty chapters...\n");

  let updated = 0;
  let errors = 0;

  for (const [chapterId, content] of Object.entries(CHAPTER_FIXES)) {
    const { data: ch, error: fetchErr } = await supabase
      .from("chapters")
      .select("title")
      .eq("id", chapterId)
      .single();

    if (fetchErr) {
      console.error(`❌ ${chapterId}: ${fetchErr.message}`);
      errors++;
      continue;
    }

    const { error: updateErr } = await supabase
      .from("chapters")
      .update({ content_markdown: content })
      .eq("id", chapterId);

    if (updateErr) {
      console.error(`❌ ${ch.title}: ${updateErr.message}`);
      errors++;
    } else {
      console.log(`✅ ${ch.title} (${content.length} chars)`);
      updated++;
    }
  }

  console.log(`\n📊 Done! ${updated} updated, ${errors} errors`);
}

main().catch(console.error);
