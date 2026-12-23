fn render(ids: &[u32]) -> String {
    ids.iter()
        .map(|id| id.to_string())
        .collect::<Vec<_>>()
        .join(",")
}

fn main() {
    println!("{}", render(&[7, 42, 9]));
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::alloc::{GlobalAlloc, Layout, System};
    use std::cell::Cell;

    thread_local! {
        static COUNT: Cell<usize> = const { Cell::new(0) };
    }

    struct Counting;

    // SAFETY: every call is passed on to the system allocator unchanged.
    unsafe impl GlobalAlloc for Counting {
        unsafe fn alloc(&self, layout: Layout) -> *mut u8 {
            let _ = COUNT.try_with(|c| c.set(c.get() + 1));
            unsafe { System.alloc(layout) }
        }
        unsafe fn dealloc(&self, ptr: *mut u8, layout: Layout) {
            unsafe { System.dealloc(ptr, layout) }
        }
    }

    #[global_allocator]
    static GLOBAL: Counting = Counting;

    #[test]
    fn joins_with_commas() {
        assert_eq!(render(&[1, 2, 3]), "1,2,3");
        assert_eq!(render(&[5]), "5");
        assert_eq!(render(&[]), "");
    }

    #[test]
    fn allocates_at_most_once() {
        let ids = vec![u32::MAX; 200];
        let before = COUNT.with(Cell::get);
        let out = render(&ids);
        let used = COUNT.with(Cell::get) - before;
        assert_eq!(out.len(), 200 * 11 - 1);
        assert!(used <= 1, "allocated {used} times");
    }
}
