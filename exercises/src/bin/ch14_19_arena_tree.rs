struct Node {
    name: String,
    parent: Option<usize>,
}

struct Tree {
    nodes: Vec<Node>,
}

impl Tree {
    fn new(root: &str) -> Self {
        Tree { nodes: vec![Node { name: root.into(), parent: None }] }
    }

    fn add(&mut self, parent: usize, name: &str) -> usize {
        self.nodes.push(Node { name: name.into(), parent: Some(parent) });
        0
    }

    fn path(&self, id: usize) -> String {
        self.nodes[id].name.clone()
    }

    fn children(&self, id: usize) -> Vec<&str> {
        Vec::new()
    }
}

fn main() {
    let mut t = Tree::new("depot");
    let bay = t.add(0, "bay");
    let shelf = t.add(bay, "shelf-3");
    println!("{} {:?}", t.path(shelf), t.children(0));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn add_returns_the_new_index() {
        let mut t = Tree::new("r");
        assert_eq!(t.add(0, "a"), 1);
        assert_eq!(t.add(1, "b"), 2);
    }

    #[test]
    fn path_runs_from_the_root() {
        let mut t = Tree::new("r");
        let a = t.add(0, "a");
        let b = t.add(a, "b");
        assert_eq!(t.path(b), "r/a/b");
        assert_eq!(t.path(0), "r");
    }

    #[test]
    fn children_are_direct_only() {
        let mut t = Tree::new("r");
        let a = t.add(0, "a");
        t.add(a, "deep");
        t.add(0, "z");
        assert_eq!(t.children(0), ["a", "z"]);
        assert!(t.children(3).is_empty());
    }
}
