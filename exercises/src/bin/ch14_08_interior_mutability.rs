use std::cell::Cell;

struct Page {
    text: String,
    views: Cell<u32>,
}

impl Page {
    fn view(&self) -> &str {
        &self.text
    }
}

fn main() {
    let page = Page { text: "CL-4821 sorted".into(), views: Cell::new(0) };
    println!("{} {}", page.view(), page.views.get());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts_each_view() {
        let page = Page { text: "x".into(), views: Cell::new(0) };
        assert_eq!(page.view(), "x");
        page.view();
        page.view();
        assert_eq!(page.views.get(), 3);
    }
}
