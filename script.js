'use strict';

document.addEventListener('DOMContentLoaded', () => {
    const viewport = document.querySelector('.carousel-viewport');
    const slides = document.querySelectorAll('.carousel-slide');
    const prevBtn = document.querySelector('.carousel-control.prev');
    const nextBtn = document.querySelector('.carousel-control.next');
    const indicators = document.querySelectorAll('.indicator-dot');
    
    if (!viewport || slides.length === 0) return;
    
    const slideCount = slides.length;
    let currentIndex = 0;
    let autoplayTimer = null;
    let isScrolling = false;
    
    /**
     * 指定したインデックスのスライドへ移動する
     * @param {number} index - 移動先スライドのインデックス
     * @param {boolean} smooth - スムーズスクロールを行うかどうか
     */
    function goToSlide(index, smooth = true) {
        // インデックスのループ処理
        if (index < 0) {
            index = slideCount - 1;
        } else if (index >= slideCount) {
            index = 0;
        }
        
        const slideWidth = viewport.clientWidth;
        
        // スクリプトでのスクロール中は一時的にスクロールイベントの自動判定を防止
        isScrolling = true;
        
        viewport.scrollTo({
            left: slideWidth * index,
            behavior: smooth ? 'smooth' : 'auto'
        });
        
        currentIndex = index;
        updateIndicators(currentIndex);
        
        // スムーズスクロール完了後にスクロール判定フラグを元に戻す
        // CSSのスクロール時間（約0.5秒）を考慮して長めに設定
        setTimeout(() => {
            isScrolling = false;
        }, 600);
    }
    
    /**
     * アクティブなインジケーター（ドット）を更新する
     * @param {number} activeIndex - アクティブにするインデックス
     */
    function updateIndicators(activeIndex) {
        indicators.forEach((dot, i) => {
            if (i === activeIndex) {
                dot.classList.add('active');
            } else {
                dot.classList.remove('active');
            }
        });
    }
    
    /**
     * スクロール位置から現在のアクティブスライドを検出する（手動フリック・スワイプの追従用）
     */
    function handleScroll() {
        if (isScrolling) return; // ボタンや自動スライド中のスクロールはスキップ
        
        const slideWidth = viewport.clientWidth;
        if (slideWidth === 0) return;
        
        // 現在のスクロール位置から最も近いスライドインデックスを算出
        const calculatedIndex = Math.round(viewport.scrollLeft / slideWidth);
        const newIndex = Math.max(0, Math.min(calculatedIndex, slideCount - 1));
        
        if (newIndex !== currentIndex) {
            currentIndex = newIndex;
            updateIndicators(currentIndex);
            resetAutoplay(); // 手動操作が行われたら自動再生タイマーをリセット
        }
    }
    
    // スクロールイベントの登録（頻繁な発火を防ぐためタイマーで制御）
    let scrollTimeout;
    viewport.addEventListener('scroll', () => {
        clearTimeout(scrollTimeout);
        scrollTimeout = setTimeout(handleScroll, 100);
    });
    
    // 左右ボタンのイベント登録
    prevBtn.addEventListener('click', () => {
        goToSlide(currentIndex - 1);
        resetAutoplay();
    });
    
    nextBtn.addEventListener('click', () => {
        goToSlide(currentIndex + 1);
        resetAutoplay();
    });
    
    // インジケータードットのクリックイベント登録
    indicators.forEach((dot, index) => {
        dot.addEventListener('click', () => {
            goToSlide(index);
            resetAutoplay();
        });
    });
    
    // 自動スライド制御用関数群（5秒間隔）
    function startAutoplay() {
        if (autoplayTimer) return;
        autoplayTimer = setInterval(() => {
            goToSlide(currentIndex + 1);
        }, 5000);
    }
    
    function stopAutoplay() {
        if (autoplayTimer) {
            clearInterval(autoplayTimer);
            autoplayTimer = null;
        }
    }
    
    function resetAutoplay() {
        stopAutoplay();
        startAutoplay();
    }
    
    // ウィンドウリサイズ時にスクロール位置がずれるのを防ぐ
    window.addEventListener('resize', () => {
        goToSlide(currentIndex, false);
    });
    
    // --- ドラッグ＆フリック（マウスドラッグスライド）機能 ---
    let isDown = false;
    let startX;
    let scrollLeftStart;
    let dragThreshold = 50; // フリックと判定する最小移動距離（px）
    let hasDragged = false;

    // マウス押下（ドラッグ開始）
    viewport.addEventListener('mousedown', (e) => {
        // コントロールボタンやインジケーターのクリック時はドラッグを開始しない
        if (e.target.closest('.carousel-control') || e.target.closest('.carousel-indicators')) {
            return;
        }
        isDown = true;
        viewport.style.cursor = 'grabbing';
        viewport.style.scrollBehavior = 'auto'; // ドラッグ追従性を上げるため一時的にスムーズスクロールを無効化
        
        startX = e.pageX - viewport.offsetLeft;
        scrollLeftStart = viewport.scrollLeft;
        hasDragged = false;
        
        stopAutoplay();
    });

    // マウスドラッグ中
    viewport.addEventListener('mousemove', (e) => {
        if (!isDown) return;
        e.preventDefault();
        
        const x = e.pageX - viewport.offsetLeft;
        const walk = x - startX;
        
        viewport.scrollLeft = scrollLeftStart - walk;
        
        if (Math.abs(walk) > 10) {
            hasDragged = true; // 一定以上マウスが動いたらドラッグ中とみなす
        }
    });

    // マウス離脱（ドラッグ終了）
    viewport.addEventListener('mouseup', (e) => {
        if (!isDown) return;
        endDrag(e);
    });

    viewport.addEventListener('mouseleave', () => {
        if (!isDown) return;
        endDrag();
    });

    // ドラッグ終了時のスナップ処理
    function endDrag(e = null) {
        isDown = false;
        viewport.style.cursor = 'grab';
        viewport.style.scrollBehavior = 'smooth'; // スムーズスクロール設定を戻す
        
        if (hasDragged && e) {
            const x = e.pageX - viewport.offsetLeft;
            const walk = x - startX;
            
            // 移動距離が閾値（dragThreshold）を超えていればスライドを切り替え、そうでなければ戻す
            if (Math.abs(walk) > dragThreshold) {
                if (walk > 0) {
                    // 右方向にドラッグ ＝ 前のスライドへ
                    goToSlide(currentIndex - 1);
                } else {
                    // 左方向にドラッグ ＝ 次のスライドへ
                    goToSlide(currentIndex + 1);
                }
            } else {
                goToSlide(currentIndex); // 元に戻す
            }
        } else {
            // 単なるクリックやドラッグなしでマウスを離した場合は現在位置をキープ
            goToSlide(currentIndex);
        }
        
        startAutoplay();
    }
    
    // 初期動作開始
    startAutoplay();
});
