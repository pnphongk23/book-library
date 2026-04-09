document.addEventListener("DOMContentLoaded", function () {
    
    // Lấy phần tử Button và thẻ DIV danh sách
    const btnShowHobbies = document.getElementById("btn-show-hobbies");
    const hobbiesList = document.getElementById("hobbies-list");

    // Bẫy lỗi không tìm thấy phần tử DOM
    if (btnShowHobbies && hobbiesList) {
        
        // Sự kiện click
        btnShowHobbies.onclick = function () {
            
            // Xử lý bật tắt Class thay vì can thiệp trực tiếp style
            hobbiesList.classList.toggle("active");
            
            // Đổi text linh hoạt
            if (hobbiesList.classList.contains("active")) {
                btnShowHobbies.textContent = "Ẩn Sở thích";
            } else {
                btnShowHobbies.textContent = "Hiển thị Sở thích";
            }
        };
        
    } else {
        console.warn("Không tìm thấy các phần tử của phần Sở thích trong DOM.");
    }
});
