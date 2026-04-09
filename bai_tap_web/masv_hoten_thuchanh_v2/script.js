// WINDOWS 95 SYSTEM SCRIPT

document.addEventListener("DOMContentLoaded", function () {
    // 1. Đồng hồ hệ thống
    const clockElement = document.getElementById("sys-clock");
    function updateClock() {
        if (!clockElement) return;
        const now = new Date();
        let hours = now.getHours();
        let minutes = now.getMinutes();
        const ampm = hours >= 12 ? 'PM' : 'AM';
        
        hours = hours % 12;
        hours = hours ? hours : 12; // 0 giờ thành 12
        minutes = minutes < 10 ? '0' + minutes : minutes;
        
        clockElement.textContent = hours + ":" + minutes + " " + ampm;
    }
    // Chạy lúc load và cập nhật mỗi 1 phút
    updateClock();
    setInterval(updateClock, 60000);

    // 2. Ẩn hiện Hobbies
    const btnToggle = document.getElementById("btn-toggle");
    const hobbiesContent = document.getElementById("hobbies-content");

    if (btnToggle && hobbiesContent) {
        btnToggle.addEventListener("click", function() {
            hobbiesContent.classList.toggle("active");
            
            if (hobbiesContent.classList.contains("active")) {
                btnToggle.textContent = "Đóng HOBBIES.EXE";
            } else {
                btnToggle.textContent = "Khởi chạy HOBBIES.EXE";
            }
        });
    }

    // 3. Nút giả lập đóng - thu nhỏ cửa sổ
    const closeBtn = document.querySelector('button[aria-label="Close"]');
    if (closeBtn) {
        closeBtn.addEventListener("click", function() {
            alert("Error: Access Denied. Cannot close system process Phong_Nguyen_Portfolio.exe.");
        });
    }
});
