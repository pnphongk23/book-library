/* JAVASCRIPT ĐƠN GIẢN THỜI WEB 2.0 */
document.addEventListener("DOMContentLoaded", function () {
    const btnShowHobbies = document.getElementById("btn-show-hobbies");
    const hobbiesList = document.getElementById("hobbies-list");

    if (btnShowHobbies && hobbiesList) {
        btnShowHobbies.onclick = function () {
            // Thay đổi Class hiển thị
            hobbiesList.classList.toggle("visible");
            
            // Xử lý logic Text trên Button
            if (hobbiesList.classList.contains("visible")) {
                btnShowHobbies.textContent = "Ẩn danh sách sở thích";
            } else {
                btnShowHobbies.textContent = "Xem sở thích của tôi";
            }
        };
    }
});
